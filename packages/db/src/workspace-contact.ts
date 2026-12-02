import type { PrismaClient } from './client';

export async function upsertWorkspaceContactFromDm(
  client: PrismaClient,
  input: { workspaceId: string; instagramIgsid: string },
) {
  const instagramIgsid = input.instagramIgsid.trim();
  if (!instagramIgsid || instagramIgsid === 'removed') return null;
  return client.workspaceContact.upsert({
    where: {
      workspaceId_instagramIgsid: {
        workspaceId: input.workspaceId,
        instagramIgsid,
      },
    },
    create: {
      workspaceId: input.workspaceId,
      instagramIgsid,
      source: 'DM',
    },
    update: {
      source: 'DM',
    },
  });
}