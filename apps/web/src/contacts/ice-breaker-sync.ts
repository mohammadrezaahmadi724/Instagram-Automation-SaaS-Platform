import { decryptSecret } from '@directora/core';
import { getPrisma } from '@directora/db';
import { createInstagramApi, resolveInstagramMode } from '@directora/instagram';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export type IceBreakerSyncResult =
  | { synced: true; mode: 'mock' | 'live' }
  | { synced: false; reason: 'NO_DATABASE' | 'NO_ACCOUNT' | 'NO_TOKEN' | 'SYNC_FAILED' };

export async function syncIceBreakersForWorkspace(workspaceId: string, questions: string[]) {
  const client = db();
  if (!client) return { synced: false, reason: 'NO_DATABASE' } satisfies IceBreakerSyncResult;
  const account = await client.instagramAccount.findFirst({
    where: { workspaceId, status: 'ACTIVE' },
    orderBy: { connectedAt: 'asc' },
  });
  if (!account) return { synced: false, reason: 'NO_ACCOUNT' } satisfies IceBreakerSyncResult;
  const key = process.env.ENCRYPTION_KEY;
  if (!account.accessTokenEnc || !account.tokenKeyId || !key) {
    return { synced: false, reason: 'NO_TOKEN' } satisfies IceBreakerSyncResult;
  }
  try {
    const accessToken = decryptSecret(
      { keyId: account.tokenKeyId, ciphertext: account.accessTokenEnc },
      key,
    );
    const api = createInstagramApi({ mode: resolveInstagramMode(process.env) });
    const result =
      questions.length === 0
        ? await api.clearIceBreakers(accessToken, account.igUserId)
        : await api.setIceBreakers(accessToken, account.igUserId, questions);
    return { synced: true, mode: result.mode } satisfies IceBreakerSyncResult;
  } catch {
    return { synced: false, reason: 'SYNC_FAILED' } satisfies IceBreakerSyncResult;
  }
}