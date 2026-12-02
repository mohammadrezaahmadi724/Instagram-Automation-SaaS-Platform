import { getPrisma } from '@directora/db';

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('database is unavailable');
  return getPrisma(url);
}

export async function ensureWallet(workspaceId: string) {
  const client = db();
  const existing = await client.workspaceWallet.findUnique({ where: { workspaceId } });
  if (existing) return existing;
  return client.workspaceWallet.create({
    data: { workspaceId, balanceRial: 0n },
  });
}

export async function walletOverview(workspaceId: string) {
  const client = db();
  const [wallet, ledger, receipts] = await Promise.all([
    ensureWallet(workspaceId),
    client.walletLedgerEntry.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    client.paymentReceipt.findMany({
      where: { workspaceId, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
      take: 15,
      include: { plan: true },
    }),
  ]);
  return {
    balanceRial: wallet.balanceRial.toString(),
    ledger: ledger.map((row) => ({
      id: row.id,
      amountRial: row.amountRial.toString(),
      direction: row.direction,
      reason: row.reason,
      createdAt: row.createdAt.toISOString(),
    })),
    approvedReceipts: receipts.map((row) => ({
      id: row.id,
      planName: row.plan?.nameFa ?? (row.kind === 'SUPPORT' ? 'حمایت' : '—'),
      amountRial: row.amountRial.toString(),
      referenceCode: row.referenceCode,
      createdAt: row.createdAt.toISOString(),
    })),
  };
}