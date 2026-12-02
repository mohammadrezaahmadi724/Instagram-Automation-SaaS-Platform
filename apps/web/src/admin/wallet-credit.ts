import { getPrisma } from '@directora/db';
import { z } from 'zod';
import { creditWorkspaceWallet } from '../wallet/ledger';
import { writeAudit } from './audit';

const schema = z.object({
  workspaceId: z.string().uuid(),
  amountRial: z.coerce.bigint().refine((value) => value > 0n && value <= 500_000_000n, {
    message: 'مبلغ نامعتبر است',
  }),
  reason: z.string().trim().min(3).max(200),
});

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return getPrisma(url);
}

export async function adminCreditWallet(actorId: string, body: unknown) {
  const client = db();
  if (!client) return { ok: false as const, status: 500, error: 'داده در دسترس نیست' };
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { ok: false as const, status: 400, error: 'درخواست شارژ نامعتبر است' };
  const workspace = await client.workspace.findUnique({ where: { id: parsed.data.workspaceId } });
  if (!workspace) return { ok: false as const, status: 404, error: 'فضای کاری پیدا نشد' };
  const entry = await client.$transaction(async (tx) =>
    creditWorkspaceWallet(tx, {
      workspaceId: parsed.data.workspaceId,
      amountRial: parsed.data.amountRial,
      reason: parsed.data.reason,
      referenceType: 'admin_credit',
      referenceId: actorId,
    }),
  );
  const wallet = await client.workspaceWallet.findUniqueOrThrow({
    where: { workspaceId: parsed.data.workspaceId },
  });
  await writeAudit({
    actorUserId: actorId,
    action: 'wallet.admin_credit',
    targetType: 'workspace',
    targetId: parsed.data.workspaceId,
    meta: {
      amountRial: parsed.data.amountRial.toString(),
      ledgerEntryId: entry.id,
    },
  });
  return {
    ok: true as const,
    data: {
      balanceRial: wallet.balanceRial.toString(),
      ledgerEntryId: entry.id,
    },
  };
}