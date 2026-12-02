import {
  acquisitionChannelLabelFa,
  formatJalali,
  parseAcquisitionChannel,
  parseSupportContactChannel,
  subscriptionStatusLabelFa,
  type AdminUserSubscriptionFilter,
  type SupportContactChannel,
  type UserAcquisitionChannel,
} from '@directora/core';
import { getPrisma, type Prisma } from '@directora/db';
import { writeAudit } from './audit';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export type AdminUsersListInput = {
  query: string;
  page: number;
  pageSize: number;
  sort: 'createdAt' | 'displayName';
  direction: 'asc' | 'desc';
  subscriptionFilter: AdminUserSubscriptionFilter;
  planId?: string | undefined;
  endsAtFrom?: Date | undefined;
  endsAtTo?: Date | undefined;
  acquisitionChannel?: UserAcquisitionChannel | undefined;
  igMin?: number | undefined;
  igMax?: number | undefined;
};

function userSearchWhere(query: string): Prisma.UserWhereInput {
  if (!query) return {};
  return {
    OR: [
      { displayName: { contains: query, mode: 'insensitive' } },
      { phoneE164: { contains: query } },
      { email: { contains: query, mode: 'insensitive' } },
    ],
  };
}

function subscriptionFilterWhere(filter: AdminUserSubscriptionFilter): Prisma.UserWhereInput {
  if (filter === 'ALL') return {};
  const now = new Date();
  const live = (status: 'ACTIVE' | 'TRIAL'): Prisma.UserWhereInput => ({
    memberships: {
      some: {
        workspace: {
          subscriptions: {
            some: { status, endsAt: { gt: now } },
          },
        },
      },
    },
  });
  if (filter === 'ACTIVE') return live('ACTIVE');
  if (filter === 'TRIAL') return live('TRIAL');
  if (filter === 'EXPIRED') {
    return {
      memberships: {
        some: {
          workspace: {
            subscriptions: {
              some: {
                OR: [{ endsAt: { lte: now } }, { status: { in: ['EXPIRED', 'CANCELED', 'PAST_DUE'] } }],
              },
            },
          },
        },
      },
    };
  }
  return {
    NOT: {
      memberships: {
        some: {
          workspace: {
            subscriptions: {
              some: { status: { in: ['ACTIVE', 'TRIAL', 'PAST_DUE'] }, endsAt: { gt: now } },
            },
          },
        },
      },
    },
  };
}

export function buildAdminUsersWhere(input: Omit<AdminUsersListInput, 'page' | 'pageSize' | 'sort' | 'direction'>) {
  const parts: Prisma.UserWhereInput[] = [];
  const search = userSearchWhere(input.query);
  if (Object.keys(search).length > 0) parts.push(search);
  const sub = subscriptionFilterWhere(input.subscriptionFilter);
  if (Object.keys(sub).length > 0) parts.push(sub);
  if (input.planId) {
    parts.push({
      memberships: {
        some: { workspace: { subscriptions: { some: { planId: input.planId } } } },
      },
    });
  }
  if (input.acquisitionChannel) {
    parts.push({ acquisitionChannel: input.acquisitionChannel });
  }
  if (input.endsAtFrom || input.endsAtTo) {
    const endsAt: Prisma.DateTimeFilter = {};
    if (input.endsAtFrom) endsAt.gte = input.endsAtFrom;
    if (input.endsAtTo) endsAt.lte = input.endsAtTo;
    parts.push({
      memberships: { some: { workspace: { subscriptions: { some: { endsAt } } } } },
    });
  }
  if (parts.length === 0) return {};
  if (parts.length === 1) return parts[0] ?? {};
  return { AND: parts };
}

type UserRowSource = {
  id: string;
  phoneE164: string | null;
  email: string | null;
  displayName: string | null;
  adminInternalNote: string | null;
  acquisitionChannel: UserAcquisitionChannel | null;
  isActive: boolean;
  isSuperAdmin: boolean;
  createdAt: Date;
  memberships: {
    workspace: {
      id: string;
      name: string;
      _count: { instagramAccounts: number };
      subscriptions: {
        id: string;
        status: string;
        startsAt: Date;
        endsAt: Date;
        planId: string;
        plan: { nameFa: string; code: string };
      }[];
    };
    role: string;
  }[];
};

export function mapAdminUserListRow(user: UserRowSource) {
  const primary = user.memberships[0]?.workspace;
  const sub = primary?.subscriptions[0];
  return {
    id: user.id,
    phoneE164: user.phoneE164,
    email: user.email,
    displayName: user.displayName,
    adminInternalNote: user.adminInternalNote,
    acquisitionChannel: user.acquisitionChannel,
    acquisitionChannelLabel: acquisitionChannelLabelFa(user.acquisitionChannel),
    isActive: user.isActive,
    isSuperAdmin: user.isSuperAdmin,
    createdAt: user.createdAt.toISOString(),
    instagramAccountCount: primary?._count.instagramAccounts ?? 0,
    workspaces: user.memberships.map((item) => ({
      id: item.workspace.id,
      name: item.workspace.name,
      role: item.role,
      instagramAccountCount: item.workspace._count.instagramAccounts,
      subscription: item.workspace.subscriptions[0]
        ? {
            id: item.workspace.subscriptions[0].id,
            status: item.workspace.subscriptions[0].status,
            planId: item.workspace.subscriptions[0].planId,
            planName: item.workspace.subscriptions[0].plan.nameFa,
            planCode: item.workspace.subscriptions[0].plan.code,
            startsAt: item.workspace.subscriptions[0].startsAt.toISOString(),
            endsAt: item.workspace.subscriptions[0].endsAt.toISOString(),
          }
        : null,
    })),
    subscription: sub
      ? {
          status: sub.status,
          planName: sub.plan.nameFa,
          planId: sub.planId,
          endsAt: sub.endsAt.toISOString(),
        }
      : null,
  };
}

function passesIgFilter(row: ReturnType<typeof mapAdminUserListRow>, igMin?: number, igMax?: number) {
  const count = row.instagramAccountCount;
  if (igMin !== undefined && count < igMin) return false;
  if (igMax !== undefined && count > igMax) return false;
  return true;
}

export async function listAdminUsersPaged(input: AdminUsersListInput) {
  const client = db();
  if (!client) return null;
  const page = Math.max(1, input.page);
  const pageSize = Math.min(50, Math.max(5, input.pageSize));
  const where = buildAdminUsersWhere(input);
  const igFilter = input.igMin !== undefined || input.igMax !== undefined;

  if (!igFilter) {
    const [total, users] = await Promise.all([
      client.user.count({ where }),
      client.user.findMany({
        where,
        orderBy: { [input.sort]: input.direction },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          memberships: {
            include: {
              workspace: {
                include: {
                  _count: { select: { instagramAccounts: true } },
                  subscriptions: { orderBy: { endsAt: 'desc' }, take: 1, include: { plan: true } },
                },
              },
            },
          },
        },
      }),
    ]);
    return { total, page, pageSize, users: users.map(mapAdminUserListRow) };
  }

  const users = await client.user.findMany({
    where,
    orderBy: { [input.sort]: input.direction },
    take: 500,
    include: {
      memberships: {
        include: {
          workspace: {
            include: {
              _count: { select: { instagramAccounts: true } },
              subscriptions: { orderBy: { endsAt: 'desc' }, take: 1, include: { plan: true } },
            },
          },
        },
      },
    },
  });
  const mapped = users.map(mapAdminUserListRow).filter((row) => passesIgFilter(row, input.igMin, input.igMax));
  const total = mapped.length;
  const slice = mapped.slice((page - 1) * pageSize, page * pageSize);
  return { total, page, pageSize, users: slice };
}

export async function getAdminUserDetail(userId: string) {
  const client = db();
  if (!client) return null;
  const user = await client.user.findUnique({
    where: { id: userId },
    include: {
      memberships: {
        include: {
          workspace: {
            include: {
              instagramAccounts: {
                select: { id: true, username: true, status: true, connectedAt: true },
              },
              subscriptions: { orderBy: { createdAt: 'desc' }, take: 20, include: { plan: true } },
              paymentReceipts: {
                orderBy: { createdAt: 'desc' },
                take: 30,
                include: { plan: true },
              },
            },
          },
        },
      },
      supportContacts: {
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { actor: { select: { id: true, displayName: true, phoneE164: true } } },
      },
    },
  });
  if (!user) return null;
  const primary = user.memberships[0]?.workspace;
  return {
    user: {
      id: user.id,
      phoneE164: user.phoneE164,
      email: user.email,
      displayName: user.displayName,
      adminInternalNote: user.adminInternalNote,
      acquisitionChannel: user.acquisitionChannel,
      acquisitionChannelLabel: acquisitionChannelLabelFa(
        user.acquisitionChannel as UserAcquisitionChannel | null,
      ),
      isActive: user.isActive,
      isSuperAdmin: user.isSuperAdmin,
      createdAt: user.createdAt.toISOString(),
    },
    workspaces: user.memberships.map((m) => ({
      id: m.workspace.id,
      name: m.workspace.name,
      role: m.role,
      instagramAccounts: m.workspace.instagramAccounts.map((a) => ({
        id: a.id,
        username: a.username,
        status: a.status,
        connectedAt: a.connectedAt.toISOString(),
      })),
      subscriptions: m.workspace.subscriptions.map((s) => ({
        id: s.id,
        status: s.status,
        planId: s.planId,
        planName: s.plan.nameFa,
        startsAt: s.startsAt.toISOString(),
        endsAt: s.endsAt.toISOString(),
      })),
      receipts: m.workspace.paymentReceipts.map((r) => ({
        id: r.id,
        kind: r.kind,
        status: r.status,
        amountRial: r.amountRial.toString(),
        referenceCode: r.referenceCode,
        createdAt: r.createdAt.toISOString(),
        planName: r.kind === 'SUPPORT' ? 'حمایت' : (r.plan?.nameFa ?? '—'),
      })),
    })),
    currentSubscription: primary?.subscriptions[0]
      ? {
          status: primary.subscriptions[0].status,
          planName: primary.subscriptions[0].plan.nameFa,
          startsAt: primary.subscriptions[0].startsAt.toISOString(),
          endsAt: primary.subscriptions[0].endsAt.toISOString(),
          workspaceId: primary.id,
        }
      : null,
    supportContacts: user.supportContacts.map((row) => ({
      id: row.id,
      channel: row.channel,
      summary: row.summary,
      createdAt: row.createdAt.toISOString(),
      actorName: row.actor.displayName ?? row.actor.phoneE164 ?? row.actor.id,
    })),
  };
}

export async function setUserAcquisitionChannel(actorId: string, userId: string, channel: UserAcquisitionChannel | null) {
  const client = db();
  if (!client) return { ok: false as const, status: 500, error: 'داده در دسترس نیست' };
  const target = await client.user.findUnique({ where: { id: userId } });
  if (!target) return { ok: false as const, status: 404, error: 'کاربر پیدا نشد' };
  await client.user.update({ where: { id: userId }, data: { acquisitionChannel: channel } });
  await writeAudit({
    actorUserId: actorId,
    action: 'user.acquisition_channel',
    targetType: 'user',
    targetId: userId,
    meta: { channel },
  });
  return { ok: true as const, data: { acquisitionChannel: channel } };
}

export async function addSupportContactLog(
  actorId: string,
  userId: string,
  channel: SupportContactChannel,
  summary: string,
) {
  const text = summary.trim();
  if (text.length < 2 || text.length > 2000) {
    return { ok: false as const, status: 400, error: 'خلاصه تماس باید بین ۲ تا ۲۰۰۰ نویسه باشد' };
  }
  const client = db();
  if (!client) return { ok: false as const, status: 500, error: 'داده در دسترس نیست' };
  const target = await client.user.findUnique({ where: { id: userId } });
  if (!target) return { ok: false as const, status: 404, error: 'کاربر پیدا نشد' };
  const row = await client.supportContactLog.create({
    data: { userId, channel, summary: text, actorUserId: actorId },
  });
  await writeAudit({
    actorUserId: actorId,
    action: 'user.support_contact',
    targetType: 'user',
    targetId: userId,
    meta: { channel, logId: row.id },
  });
  return { ok: true as const, data: { id: row.id } };
}

export async function adjustUserSubscriptionDays(
  actorId: string,
  userId: string,
  workspaceId: string,
  daysDelta: number,
  reason: string,
  confirmed: boolean,
) {
  if (!confirmed) return { ok: false as const, status: 400, error: 'تأیید دوباره لازم است' };
  const note = reason.trim();
  if (note.length < 3 || note.length > 500) {
    return { ok: false as const, status: 400, error: 'دلیل باید بین ۳ تا ۵۰۰ نویسه باشد' };
  }
  if (!Number.isInteger(daysDelta) || daysDelta === 0 || Math.abs(daysDelta) > 366) {
    return { ok: false as const, status: 400, error: 'تغییر روز نامعتبر است' };
  }
  const client = db();
  if (!client) return { ok: false as const, status: 500, error: 'داده در دسترس نیست' };
  const membership = await client.membership.findFirst({
    where: { userId, workspaceId },
    include: { user: true, workspace: true },
  });
  if (!membership) return { ok: false as const, status: 404, error: 'فضای کاری برای این کاربر نیست' };
  const sub = await client.subscription.findFirst({
    where: { workspaceId, status: { in: ['TRIAL', 'ACTIVE', 'PAST_DUE'] } },
    orderBy: { endsAt: 'desc' },
  });
  if (!sub) return { ok: false as const, status: 409, error: 'اشتراک فعالی برای تغییر نیست' };
  const beforeEndsAt = sub.endsAt.toISOString();
  const afterEndsAt = new Date(sub.endsAt.getTime() + daysDelta * 86_400_000);
  if (afterEndsAt.getTime() < Date.now() - 86_400_000) {
    return { ok: false as const, status: 400, error: 'تاریخ پایان خیلی گذشته می‌شود' };
  }
  const actor = await client.user.findUnique({ where: { id: actorId } });
  await client.subscription.update({
    where: { id: sub.id },
    data: { endsAt: afterEndsAt, status: afterEndsAt.getTime() > Date.now() ? sub.status : 'EXPIRED' },
  });
  await writeAudit({
    actorUserId: actorId,
    action: 'subscription.adjust_days',
    targetType: 'subscription',
    targetId: sub.id,
    meta: {
      userId,
      workspaceId,
      daysDelta,
      reason: note,
      beforeEndsAt,
      afterEndsAt: afterEndsAt.toISOString(),
      actorDisplayName: actor?.displayName ?? null,
    },
  });
  return { ok: true as const, data: { endsAt: afterEndsAt.toISOString() } };
}

export async function exportAdminUsersCsv(input: Omit<AdminUsersListInput, 'page' | 'pageSize' | 'sort' | 'direction'>) {
  const client = db();
  if (!client) return null;
  const where = buildAdminUsersWhere(input);
  const users = await client.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 5000,
    include: {
      _count: { select: { supportContacts: true } },
      supportContacts: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } },
      memberships: {
        include: {
          workspace: {
            include: {
              _count: { select: { instagramAccounts: true } },
              subscriptions: { orderBy: { endsAt: 'desc' }, take: 1, include: { plan: true } },
            },
          },
        },
      },
    },
  });
  let rows = users.map(mapAdminUserListRow);
  if (input.igMin !== undefined || input.igMax !== undefined) {
    rows = rows.filter((row) => passesIgFilter(row, input.igMin, input.igMax));
  }
  const header = [
    'id',
    'displayName',
    'phoneE164',
    'email',
    'acquisitionChannel',
    'planCode',
    'subscriptionStatus',
    'subscriptionEndsAt',
    'instagramAccountCount',
    'supportContactCount',
    'lastSupportContactAt',
    'isActive',
    'createdAt',
  ];
  const lines = [header.join(',')];
  const esc = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const source = users[index];
    if (!row || !source) continue;
    const sub = row.subscription;
    const contactCount = source._count.supportContacts;
    const lastContact = source.supportContacts[0]?.createdAt;
    lines.push(
      [
        esc(row.id),
        esc(row.displayName ?? ''),
        esc(row.phoneE164 ?? ''),
        esc(row.email ?? ''),
        esc(acquisitionChannelLabelFa(row.acquisitionChannel)),
        esc(row.workspaces[0]?.subscription?.planCode ?? ''),
        esc(sub?.status ? subscriptionStatusLabelFa(sub.status) : ''),
        esc(sub?.endsAt ? formatJalali(new Date(sub.endsAt), 'numeric') : ''),
        String(row.instagramAccountCount),
        String(contactCount),
        esc(lastContact ? formatJalali(lastContact, 'numeric') : ''),
        row.isActive ? 'true' : 'false',
        esc(formatJalali(new Date(row.createdAt), 'numeric')),
      ].join(','),
    );
  }
  return lines.join('\n');
}

export { parseAcquisitionChannel, parseSupportContactChannel };