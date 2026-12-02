/** Remaining value of current subscription window, in integer Rial (ADR-011). */
export function prorateCreditRial(input: {
  planPriceRial: bigint;
  durationDays: number;
  endsAt: Date;
  now?: Date;
}): bigint {
  const now = input.now ?? new Date();
  if (input.durationDays <= 0 || input.planPriceRial <= 0n) return 0n;
  const msLeft = Math.max(0, input.endsAt.getTime() - now.getTime());
  const daysLeft = Math.ceil(msLeft / 86_400_000);
  if (daysLeft <= 0) return 0n;
  return (input.planPriceRial * BigInt(daysLeft)) / BigInt(input.durationDays);
}

export function applyPercentDiscount(amountRial: bigint, percentOff: number): bigint {
  const pct = Math.min(100, Math.max(0, Math.floor(percentOff)));
  if (pct === 0) return amountRial;
  const discount = (amountRial * BigInt(pct)) / 100n;
  const next = amountRial - discount;
  return next < 0n ? 0n : next;
}

export function checkoutAmountRial(input: {
  planPriceRial: bigint;
  prorateCreditRial?: bigint;
  percentOff?: number;
}): bigint {
  let amount = input.planPriceRial;
  const credit = input.prorateCreditRial ?? 0n;
  if (credit > 0n) amount = amount > credit ? amount - credit : 0n;
  if (input.percentOff) amount = applyPercentDiscount(amount, input.percentOff);
  return amount;
}