import { getRedis } from '../auth/redis';

export async function rateLimitExceeded(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const client = await getRedis().catch(() => null);
  if (!client) return true;
  const count = await client.incr(key);
  if (count === 1) await client.expire(key, windowSeconds);
  return count > limit;
}