import { beforeEach, describe, expect, it, vi } from 'vitest';
import { destinationConflictsServiceLine, testSmsProviderDraft } from './sms-draft-test';

const { dispatchOtp, dispatchText } = vi.hoisted(() => ({
  dispatchOtp: vi.fn(),
  dispatchText: vi.fn(),
}));

vi.mock('./sms-runtime', () => ({
  writeSmsLog: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@directora/messaging', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@directora/messaging')>();
  return {
    ...actual,
    dispatchOtp,
    dispatchText,
    buildSmsAdapter: vi.fn(() => ({
      id: 'ippanel',
      label: 'mock',
      verified: false,
      capabilities: { pattern: true, balance: false, deliveryReport: false, inbound: false },
      sendPattern: vi.fn(),
    })),
  };
});

describe('sms draft provider test', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ENCRYPTION_KEY = 'b'.repeat(64);
    process.env.ENCRYPTION_KEY_ID = 'unit-test';
    dispatchOtp.mockResolvedValue({
      result: { providerMessageId: 'out-1' },
      providerId: 'draft',
    });
  });

  it('rejects service line as destination', async () => {
    expect(destinationConflictsServiceLine('+989121234567', '09121234567')).toBe(true);
    const result = await testSmsProviderDraft('admin', {
      adapter: 'ippanel',
      credentials: { apiKey: 'tok' },
      serviceLine: '09128817343',
      otpTemplate: 'p1',
      settingsJson: { otpParamName: 'code' },
      phone: '09128817343',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('خط خدماتی');
  });

  it('normalizes 09 phone and calls dispatchOtp with allowConsoleText false', async () => {
    const result = await testSmsProviderDraft('admin', {
      adapter: 'ippanel',
      credentials: { apiKey: 'tok' },
      serviceLine: '+983000505',
      otpTemplate: 'p1',
      settingsJson: { otpParamName: 'code' },
      phone: '09128817343',
    });
    expect(result.ok).toBe(true);
    expect(dispatchOtp).toHaveBeenCalledOnce();
    const opts = dispatchOtp.mock.calls[0]?.[3] as { allowConsoleText: boolean };
    expect(opts.allowConsoleText).toBe(false);
  });
});