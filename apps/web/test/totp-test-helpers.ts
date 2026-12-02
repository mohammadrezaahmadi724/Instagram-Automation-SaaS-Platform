import { createHash } from 'node:crypto';
import { getPrisma } from '@directora/db';
import { generateTotpSecret } from '@directora/core';
import { encryptTotpSecret } from '../src/auth/totp-crypto';

export async function satisfyAdminTotpGate(userId: string, sessionToken: string) {
  if (!process.env.ENCRYPTION_KEY) process.env.ENCRYPTION_KEY = '11'.repeat(32);
  if (!process.env.ENCRYPTION_KEY_ID) process.env.ENCRYPTION_KEY_ID = 'v1';
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL missing');
  const db = getPrisma(url);
  const secret = generateTotpSecret();
  const encrypted = encryptTotpSecret(secret);
  const now = new Date();
  await db.user.update({
    where: { id: userId },
    data: {
      totpSecretEnc: encrypted.ciphertext,
      totpSecretKeyId: encrypted.keyId,
      totpEnabledAt: now,
    },
  });
  await db.session.updateMany({
    where: { tokenHash: createHash('sha256').update(sessionToken).digest('hex'), userId },
    data: { totpVerifiedAt: now },
  });
  return secret;
}