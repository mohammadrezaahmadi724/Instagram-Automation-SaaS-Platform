import { getPrisma } from '@directora/db';
import { iceBreakerSchema } from './schemas';
import { syncIceBreakersForWorkspace } from './ice-breaker-sync';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('database is unavailable');
  return getPrisma(url);
}

export async function listIceBreakers(workspaceId: string) {
  return db().workspaceIceBreaker.findMany({
    where: { workspaceId },
    orderBy: { sortOrder: 'asc' },
  });
}

export async function replaceIceBreakers(workspaceId: string, input: unknown) {
  const parsed = iceBreakerSchema.parse(input);
  await db().$transaction(async (tx) => {
    await tx.workspaceIceBreaker.deleteMany({ where: { workspaceId } });
    if (parsed.questions.length === 0) return;
    await tx.workspaceIceBreaker.createMany({
      data: parsed.questions.map((item, index) => ({
        workspaceId,
        question: item.question,
        sortOrder: index,
      })),
    });
  });
  const rows = await listIceBreakers(workspaceId);
  const sync = await syncIceBreakersForWorkspace(
    workspaceId,
    rows.map((row) => row.question),
  );
  return { rows, sync };
}