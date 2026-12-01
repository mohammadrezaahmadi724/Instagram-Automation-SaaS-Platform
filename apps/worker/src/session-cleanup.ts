import { getPrisma } from '@directora/db';

export async function purgeStaleSessions(): Promise<number> {
  const url = process.env.DATABASE_URL;
  if (!url) return 0;
  const db = getPrisma(url);
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const result = await db.session.deleteMany({
    where: {
      OR: [
        { expiresAt: { lt: cutoff } },
        { AND: [{ revokedAt: { not: null } }, { revokedAt: { lt: cutoff } }] },
      ],
    },
  });
  return result.count;
}