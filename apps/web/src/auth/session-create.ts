import { randomBytes } from 'node:crypto';
import type { PrismaClient } from '@directora/db';

type Db = Pick<
  PrismaClient,
  'membership' | 'plan' | 'workspace' | 'subscription' | 'session'
>;

export async function bootstrapUserWorkspace(tx: Db, userId: string) {
  const memberships = await tx.membership.count({ where: { userId } });
  if (memberships > 0) {
    const first = await tx.membership.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    return first?.workspaceId ?? null;
  }
  const plan = await tx.plan.findUnique({ where: { code: 'FREE_TRIAL' } });
  if (!plan) throw new Error('trial plan missing');
  const workspace = await tx.workspace.create({
    data: { name: 'فضای کاری من', slug: `ws-${randomBytes(4).toString('hex')}` },
  });
  await tx.membership.create({
    data: { workspaceId: workspace.id, userId, role: 'OWNER' },
  });
  const startsAt = new Date();
  const endsAt = new Date(startsAt.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
  await tx.subscription.create({
    data: {
      workspaceId: workspace.id,
      planId: plan.id,
      status: 'TRIAL',
      startsAt,
      endsAt,
    },
  });
  return workspace.id;
}

export async function createSessionRow(
  tx: Db,
  input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    workspaceId: string | null;
    authMethod: string;
    ipHash: string | null;
    userAgent: string | null;
    deviceHash?: string | null;
  },
) {
  await tx.session.create({
    data: {
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      activeWorkspaceId: input.workspaceId,
      authMethod: input.authMethod,
      ipHash: input.ipHash,
      userAgent: input.userAgent?.slice(0, 200) ?? null,
      deviceHash: input.deviceHash ?? null,
      lastSeenAt: new Date(),
    },
  });
}