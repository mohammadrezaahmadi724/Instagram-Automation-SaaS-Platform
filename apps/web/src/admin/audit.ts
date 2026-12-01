import { getPrisma } from '@directora/db';
import { redactForAudit } from './redact-audit';

function prisma() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export async function writeAudit(input: {
  actorUserId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  meta?: Record<string, unknown>;
  ipHash?: string | null;
}) {
  const db = prisma();
  if (!db) return;
  const before = input.meta?.before;
  const after = input.meta?.after;
  const metaJson = redactForAudit({
    ...(before !== undefined ? { before } : {}),
    ...(after !== undefined ? { after } : {}),
    ...Object.fromEntries(
      Object.entries(input.meta ?? {}).filter(([key]) => key !== 'before' && key !== 'after'),
    ),
  });
  await db.auditLog.create({
    data: {
      actorUserId: input.actorUserId ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      metaJson: metaJson as object,
      ipHash: input.ipHash ?? null,
    },
  });
}