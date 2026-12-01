import { nonProductionRuntime } from './runtime-env';
import { getRedis } from './redis';

export function emailTestHelperEnabled() {
  return nonProductionRuntime() && process.env.EMAIL_TEST_HELPER === '1';
}

export async function rememberEmailTestLink(to: string, path: string) {
  if (!emailTestHelperEnabled()) return;
  const client = await getRedis();
  if (!client) return;
  await client.set(`email:test:${to}`, path, 'EX', 120);
}

export async function readEmailTestLink(to: string) {
  if (!emailTestHelperEnabled()) return null;
  const client = await getRedis();
  if (!client) return null;
  return client.get(`email:test:${to}`);
}