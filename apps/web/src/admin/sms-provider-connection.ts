import { createHash } from 'node:crypto';
import { decryptSecret, encryptSecret, normalizeSmsParamName } from '@directora/core';

const RECEIPT_TTL_MS = 10 * 60 * 1000;

export type SmsConnectionSnapshot = {
  adapter: string;
  apiKey: string;
  serviceLine: string;
  otpTemplate: string;
  otpParamName: string;
  adsLine: string;
};

export function encryptionEnv() {
  const key = process.env.ENCRYPTION_KEY;
  const keyId = process.env.ENCRYPTION_KEY_ID;
  if (!key || !keyId) return null;
  return { key, keyId };
}

export function smsConnectionFingerprint(snapshot: SmsConnectionSnapshot): string {
  const canonical = [
    snapshot.adapter.trim(),
    snapshot.apiKey,
    snapshot.serviceLine.trim(),
    snapshot.otpTemplate.trim(),
    snapshot.otpParamName.trim(),
    snapshot.adsLine.trim(),
  ].join('\x1f');
  return createHash('sha256').update(canonical, 'utf8').digest('base64url');
}

export function issueDraftTestReceipt(actorUserId: string, fingerprint: string): string | null {
  const keys = encryptionEnv();
  if (!keys) return null;
  const payload = JSON.stringify({
    v: 1,
    userId: actorUserId,
    fingerprint,
    exp: Date.now() + RECEIPT_TTL_MS,
  });
  const encrypted = encryptSecret(payload, keys.key, keys.keyId);
  return JSON.stringify(encrypted);
}

export function verifyDraftTestReceipt(
  actorUserId: string,
  draftTestId: string,
  fingerprint: string,
): boolean {
  const keys = encryptionEnv();
  if (!keys) return false;
  try {
    const parsed = JSON.parse(draftTestId) as { keyId?: string; ciphertext?: string };
    if (!parsed.keyId || !parsed.ciphertext) return false;
    const plain = decryptSecret(
      { keyId: parsed.keyId, ciphertext: parsed.ciphertext },
      keys.key,
    );
    const body = JSON.parse(plain) as { userId?: string; fingerprint?: string; exp?: number };
    if (body.userId !== actorUserId) return false;
    if (body.fingerprint !== fingerprint) return false;
    if (typeof body.exp !== 'number' || body.exp < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

export function resolvedOtpParamName(
  adapter: string,
  settings: Record<string, unknown>,
): { name: string } | { error: string } {
  if (adapter !== 'ippanel' && adapter !== 'smsir') {
    return { name: '' };
  }
  const raw =
    typeof settings.otpParamName === 'string'
      ? settings.otpParamName
      : adapter === 'ippanel'
        ? 'code'
        : 'Code';
  const norm = normalizeSmsParamName(raw);
  if (!norm.ok) return { error: norm.error };
  return { name: norm.name };
}

export const SAVE_WITHOUT_TEST_ERROR =
  'اول تست اتصال را با همین مقادیر بفرستید و بعد ذخیره کنید.';