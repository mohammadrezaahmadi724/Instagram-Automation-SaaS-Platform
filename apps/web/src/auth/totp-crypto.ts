import { decryptSecret, encryptSecret } from '@directora/core';

export function encryptionKeys() {
  const key = process.env.ENCRYPTION_KEY?.trim();
  const keyId = process.env.ENCRYPTION_KEY_ID?.trim();
  if (!key || !keyId) return null;
  return { key, keyId };
}

export function encryptTotpSecret(secretBase32: string) {
  const keys = encryptionKeys();
  if (!keys) throw new Error('encryption not configured');
  return encryptSecret(secretBase32, keys.key, keys.keyId);
}

export function decryptTotpSecret(ciphertext: string, keyId: string) {
  const keys = encryptionKeys();
  if (!keys) throw new Error('encryption not configured');
  return decryptSecret({ ciphertext, keyId }, keys.key);
}

export function authPepper() {
  const value = process.env.AUTH_SECRET?.trim();
  if (!value || value.length < 16) return null;
  return value;
}