/** Mask E.164 Iran numbers for admin UI: +98912***4567 */
export function maskPhoneE164(phoneE164: string): string {
  const digits = phoneE164.replace(/\D/g, '');
  if (digits.length < 10) return '***';
  const local = digits.startsWith('98') ? `0${digits.slice(2)}` : digits;
  if (local.length < 10) return '***';
  return `${local.slice(0, 4)}***${local.slice(-4)}`;
}