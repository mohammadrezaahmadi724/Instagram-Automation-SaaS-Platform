'use client';

import { formatRialAsToman } from '@directora/core';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export function WalletHeaderChip() {
  const [balance, setBalance] = useState<string | null>(null);
  useEffect(() => {
    void fetch('/api/wallet')
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { balanceRial?: string } | null) => {
        if (body?.balanceRial !== undefined) setBalance(body.balanceRial);
      })
      .catch(() => setBalance(null));
  }, []);
  if (balance === null) return null;
  return (
    <Link
      href="/app/wallet"
      className="hidden items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium tabular-nums hover:bg-surface-sunken md:inline-flex"
      title="کیف پول"
    >
      {formatRialAsToman(BigInt(balance))}
    </Link>
  );
}