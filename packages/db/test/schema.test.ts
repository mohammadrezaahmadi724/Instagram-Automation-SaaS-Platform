import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const schema = readFileSync(new URL('../prisma/schema.prisma', import.meta.url), 'utf8');

describe('schema', () => {
  it('has core migrations and auth extensions', () => {
    const migrations = readdirSync(new URL('../prisma/migrations', import.meta.url));
    expect(migrations.some((name) => name.endsWith('_init'))).toBe(true);
    expect(migrations.some((name) => name.includes('auth_methods_audit'))).toBe(true);
    expect(migrations.some((name) => name.includes('sms_messaging'))).toBe(true);
    expect(schema).toContain('model SmsProviderConfig');
    expect(schema).toContain('passwordHash');
    expect(schema).toContain('model AuditLog');
    expect(schema).toContain('model AuthToken');
    expect(schema).toContain('phoneE164');
    expect(schema).toContain('model Workspace');
    expect(schema).toContain('model User');
    expect(schema).toContain('model Membership');
  });
});
