import { normalizePasswordInput } from '@directora/core/password-policy';
import { hash, verify } from '@node-rs/argon2';

const options = {
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

export async function hashPassword(password: string) {
  return hash(normalizePasswordInput(password), options);
}

export async function verifyPassword(hashValue: string, password: string) {
  return verify(hashValue, normalizePasswordInput(password), options);
}

export function needsPasswordRehash(hashValue: string) {
  return !hashValue.startsWith('$argon2id$');
}