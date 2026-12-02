import type { Prisma } from '@directora/db';

type Tx = Pick<Prisma.TransactionClient, 'workspaceWallet' | 'walletLedgerEntry'>;

export async function ensureWalletInTransaction(tx: Tx, workspaceId: string) {
  const existing = await tx.workspaceWallet.findUnique({ where: { workspaceId } });
  if (existing) return existing;
  return tx.workspaceWallet.create({
    data: { workspaceId, balanceRial: 0n },
  });
}

export async function creditWorkspaceWallet(
  tx: Tx,
  input: {
    workspaceId: string;
    amountRial: bigint;
    reason: string;
    referenceType?: string;
    referenceId?: string;
  },
) {
  if (input.amountRial <= 0n) throw new Error('invalid-amount');
  await ensureWalletInTransaction(tx, input.workspaceId);
  await tx.workspaceWallet.update({
    where: { workspaceId: input.workspaceId },
    data: { balanceRial: { increment: input.amountRial } },
  });
  return tx.walletLedgerEntry.create({
    data: {
      workspaceId: input.workspaceId,
      amountRial: input.amountRial,
      direction: 'IN',
      reason: input.reason.slice(0, 200),
      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,
    },
  });
}