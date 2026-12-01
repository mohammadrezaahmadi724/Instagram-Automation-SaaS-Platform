import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

function isPrivateIp(host: string) {
  const kind = isIP(host);
  if (kind === 4) {
    const parts = host.split('.').map(Number);
    const a = parts[0] ?? 0;
    const b = parts[1] ?? 0;
    if (a === 127) return true;
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    return false;
  }
  if (kind === 6) {
    const lower = host.toLowerCase();
    if (lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe80')) return true;
  }
  return false;
}

const blockedHosts = new Set(['localhost', 'metadata.google.internal']);

export type SsrfOptions = {
  requireHttpsInProduction: boolean;
  isProduction: boolean;
};

export async function assertSafeSmsUrl(rawUrl: string, options: SsrfOptions) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('آدرس HTTP نامعتبر است');
  }
  if (options.isProduction && options.requireHttpsInProduction && url.protocol !== 'https:') {
    throw new Error('فقط https در محیط تولید مجاز است');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('پروتکل پشتیبانی نمی‌شود');
  }
  const host = url.hostname.toLowerCase();
  if (blockedHosts.has(host)) throw new Error('میزبان مجاز نیست');
  if (isIP(host)) {
    if (isPrivateIp(host)) throw new Error('آدرس IP خصوصی مجاز نیست');
    return;
  }
  const records = await lookup(host, { all: true });
  for (const record of records) {
    if (isPrivateIp(record.address)) throw new Error('میزبان به IP خصوصی resolve می‌شود');
  }
}