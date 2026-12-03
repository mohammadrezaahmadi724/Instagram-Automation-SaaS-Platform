import { headers } from 'next/headers';

export async function readCspNonce(): Promise<string | undefined> {
  const list = await headers();
  return list.get('x-nonce') ?? undefined;
}