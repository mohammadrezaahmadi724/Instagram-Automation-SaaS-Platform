import { beforeEach, describe, expect, it, vi } from 'vitest';

const createRow = vi.fn();

vi.mock('@directora/db', () => ({
  getPrisma: () => ({
    smsProviderConfig: { create: createRow },
  }),
}));

describe('createSmsProvider gate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = 'postgres://local/test';
    process.env.ENCRYPTION_KEY = 'd'.repeat(64);
    process.env.ENCRYPTION_KEY_ID = 'unit';
  });

  it('rejects create without draftTestId', async () => {
    const { createSmsProvider } = await import('./sms-service');
    const result = await createSmsProvider('admin-1', {
      adapter: 'ippanel',
      label: 'فراز',
      credentials: { apiKey: 'tok' },
      serviceLine: '+983000505',
      otpTemplate: 'p1',
      settingsJson: { otpParamName: 'code' },
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(400);
    expect(createRow).not.toHaveBeenCalled();
  });
});