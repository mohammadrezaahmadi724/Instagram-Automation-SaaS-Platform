import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hash } from '@node-rs/argon2';
import { getPrisma } from '../packages/db/src/client.ts';
import { normalizePasswordInput, passwordPolicyError } from '../packages/core/src/password-policy.ts';
import { normalizeEmail } from '../apps/web/src/auth/email-normalize.ts';

try {
  process.loadEnvFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env'));
} catch {
  // DATABASE_URL may already be in the environment.
}

const argon2Options = { memoryCost: 19456, timeCost: 2, parallelism: 1 };

const emailRaw = process.argv[2];
const password = process.argv[3];
if (!emailRaw || !password) {
  console.error('usage: admin:set-password <email> <password>');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('admin:set-password: DATABASE_URL is required');
  process.exit(1);
}

const email = normalizeEmail(emailRaw);
if (!email) {
  console.error('admin:set-password: invalid email');
  process.exit(1);
}
const policy = passwordPolicyError(password, { email });
if (policy) {
  console.error(`admin:set-password: ${policy}`);
  process.exit(1);
}

const db = getPrisma(process.env.DATABASE_URL);
const user = await db.user.findUnique({ where: { email } });
if (!user) {
  console.error('کاربر با این ایمیل یافت نشد');
  await db.$disconnect();
  process.exit(1);
}

const passwordHash = await hash(normalizePasswordInput(password), argon2Options);
await db.user.update({
  where: { id: user.id },
  data: {
    passwordHash,
    passwordUpdatedAt: new Date(),
    emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
    failedLoginCount: 0,
    lockedUntil: null,
  },
});
console.log('رمز عبور تنظیم شد');
await db.$disconnect();