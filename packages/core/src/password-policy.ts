import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

let blocklist: Set<string> | null = null;

function loadBlocklist() {
  if (blocklist) return blocklist;
  const file = path.join(root, 'data', 'common-passwords.txt');
  const lines = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim().toLowerCase())
    .filter(Boolean);
  blocklist = new Set(lines);
  return blocklist;
}

export function normalizePasswordInput(password: string) {
  return password.normalize('NFKC');
}

export function passwordPolicyError(
  password: string,
  context?: { email?: string; phoneE164?: string },
): string | null {
  const value = normalizePasswordInput(password);
  if (value.length < 10 || value.length > 128) return 'رمز عبور باید بین ۱۰ و ۱۲۸ نویسه باشد';
  if (loadBlocklist().has(value.toLowerCase())) return 'رمز عبور بیش‌ازحد رایج است';
  const email = context?.email?.trim().toLowerCase();
  const phone = context?.phoneE164?.trim();
  if (email && value.toLowerCase() === email) return 'رمز عبور نباید با ایمیل یکسان باشد';
  if (phone && value === phone) return 'رمز عبور نباید با شماره موبایل یکسان باشد';
  return null;
}

/** Used when the account does not exist — same wall time, no user enumeration. */
export function dummyPasswordDigest(pepper: string) {
  return createHash('sha256').update(`dummy:${pepper}`).digest('hex');
}