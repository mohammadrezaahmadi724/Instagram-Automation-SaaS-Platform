import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_STEP_SEC = 30;
const TOTP_DIGITS = 6;

function base32Decode(input: string): Buffer {
  const cleaned = input.replace(/=+$/u, '').replace(/\s+/gu, '').toUpperCase();
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx < 0) throw new Error('invalid base32 secret');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function hotp(secret: Buffer, counter: bigint, digits: number): string {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(counter);
  const digest = createHmac('sha1', secret).update(buf).digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const code =
    ((digest[offset]! & 0x7f) << 24) |
    ((digest[offset + 1]! & 0xff) << 16) |
    ((digest[offset + 2]! & 0xff) << 8) |
    (digest[offset + 3]! & 0xff);
  const mod = 10 ** digits;
  return String(code % mod).padStart(digits, '0');
}

export function totpAt(secretBase32: string, unixMs: number, windowSteps = 0): string {
  const secret = base32Decode(secretBase32);
  const counter = BigInt(Math.floor(unixMs / 1000 / TOTP_STEP_SEC) + windowSteps);
  return hotp(secret, counter, TOTP_DIGITS);
}

export function totpNow(secretBase32: string): string {
  return totpAt(secretBase32, Date.now(), 0);
}

export function verifyTotpCode(secretBase32: string, code: string, skewSteps = 1, atMs = Date.now()): boolean {
  const normalized = code.replace(/\D/gu, '');
  if (!/^\d{6}$/u.test(normalized)) return false;
  for (let delta = -skewSteps; delta <= skewSteps; delta += 1) {
    const expected = totpAt(secretBase32, atMs, delta);
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(normalized, 'utf8');
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }
  return false;
}

function randomBase32(byteLength: number): string {
  const bytes = randomBytes(byteLength);
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]!;
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31]!;
  return output;
}

export function generateTotpSecret(): string {
  return randomBase32(20);
}

export function buildOtpAuthUri(input: {
  secret: string;
  account: string;
  issuer: string;
}): string {
  const label = encodeURIComponent(`${input.issuer}:${input.account}`);
  const issuer = encodeURIComponent(input.issuer);
  return `otpauth://totp/${label}?secret=${input.secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}

const BACKUP_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateBackupCodes(count = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    let raw = '';
    for (let j = 0; j < 8; j += 1) {
      raw += BACKUP_ALPHABET[randomBytes(1)[0]! % BACKUP_ALPHABET.length];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
  }
  return codes;
}

export function normalizeBackupCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/gu, '');
}

export function hashBackupCode(code: string, pepper: string): string {
  const normalized = normalizeBackupCode(code).replace(/-/gu, '');
  return createHash('sha256').update(`${pepper}:${normalized}`, 'utf8').digest('hex');
}

export function backupCodeMatches(hash: string, code: string, pepper: string): boolean {
  const next = hashBackupCode(code, pepper);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(next, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}