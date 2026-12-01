import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultAuthMethodsSetting } from '../packages/core/src/auth-methods-default.ts';
import { getPrisma } from '../packages/db/src/client.ts';

try {
  process.loadEnvFile(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env'));
} catch {
  // DATABASE_URL may already be in the environment.
}

if (!process.env.DATABASE_URL) {
  console.error('admin:reset-auth-methods: DATABASE_URL is required');
  process.exit(1);
}

const defaults = defaultAuthMethodsSetting();
const db = getPrisma(process.env.DATABASE_URL);
await db.systemSetting.upsert({
  where: { key: 'auth.methods' },
  create: { key: 'auth.methods', valueJson: defaults },
  update: { valueJson: defaults },
});
console.log('auth.methods به پیش‌فرض بازنشانی شد');
await db.$disconnect();