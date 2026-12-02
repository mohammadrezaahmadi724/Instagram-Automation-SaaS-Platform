import { getPrisma } from '@directora/db';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('database is unavailable');
  return getPrisma(url);
}

export async function notificationSummary(userId: string) {
  const unread = await db().inAppNotification.count({
    where: { userId, readAt: null },
  });
  return { unread };
}

export async function listNotifications(userId: string, workspaceId: string | null, limit = 40) {
  const rows = await db().inAppNotification.findMany({
    where: {
      userId,
      OR: [{ workspaceId: null }, ...(workspaceId ? [{ workspaceId }] : [])],
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
  return rows.map((row) => ({
    id: row.id,
    titleFa: row.titleFa,
    bodyFa: row.bodyFa,
    href: row.href,
    readAt: row.readAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    eventKey: row.eventKey,
  }));
}

export async function markNotificationRead(userId: string, id: string) {
  const updated = await db().inAppNotification.updateMany({
    where: { id, userId, readAt: null },
    data: { readAt: new Date() },
  });
  return updated.count === 1;
}

export async function markAllNotificationsRead(userId: string) {
  const result = await db().inAppNotification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return result.count;
}