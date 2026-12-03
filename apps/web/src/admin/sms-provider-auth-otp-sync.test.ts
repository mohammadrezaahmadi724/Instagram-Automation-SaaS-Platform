import { beforeEach, describe, expect, it, vi } from 'vitest';
import { syncProviderAuthOtpTemplate } from './sms-provider-auth-otp-sync';

const upsert = vi.fn();
const findUnique = vi.fn();

const client = {
  smsTemplate: { upsert, findUnique },
} as unknown as ReturnType<typeof import('@directora/db').getPrisma>;

describe('syncProviderAuthOtpTemplate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates auth.otp binding on first save', async () => {
    findUnique.mockResolvedValue(null);
    await syncProviderAuthOtpTemplate(
      client,
      {
        id: 'p1',
        adapter: 'smsir',
        otpTemplate: '193453',
        settingsJson: { otpParamName: 'Code' },
      },
      null,
    );
    expect(upsert).toHaveBeenCalledOnce();
    expect(upsert.mock.calls[0]?.[0]?.create?.isEnabled).toBe(true);
  });

  it('does not re-enable manually disabled binding when unchanged', async () => {
    findUnique.mockResolvedValue({
      id: 't1',
      isEnabled: false,
      providerTemplateId: '193453',
    });
    await syncProviderAuthOtpTemplate(
      client,
      {
        id: 'p1',
        adapter: 'smsir',
        otpTemplate: '193453',
        settingsJson: { otpParamName: 'Code' },
      },
      { otpTemplate: '193453', settingsJson: { otpParamName: 'Code' } },
    );
    expect(upsert).not.toHaveBeenCalled();
  });
});