import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hashOtp } from './otp';

const userFindUnique = vi.fn();
const userUpdate = vi.fn();
const otpFindFirst = vi.fn();
const otpUpdate = vi.fn();
const otpUpdateMany = vi.fn();

vi.mock('@directora/db', () => ({
  getPrisma: () => ({
    user: { findUnique: userFindUnique, update: userUpdate },
    otpCode: { findFirst: otpFindFirst, update: otpUpdate, updateMany: otpUpdateMany },
  }),
}));

vi.mock('../admin/audit', () => ({ writeAudit: vi.fn() }));
vi.mock('../messaging/sms-notify', () => ({ notifySms: vi.fn() }));

describe('verifyAccountPhoneOtp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = 'postgres://local/test';
    process.env.AUTH_SECRET = 'integration-auth-secret';
  });

  it('rejects when phone belongs to another user', async () => {
    const phone = '+989121234567';
    const code = '123456';
    otpFindFirst.mockResolvedValue({
      id: 'otp1',
      codeHash: hashOtp(phone, code, process.env.AUTH_SECRET!),
      expiresAt: new Date(Date.now() + 60_000),
      attempts: 0,
      consumedAt: null,
      createdAt: new Date(),
    });
    otpUpdate.mockResolvedValue({});
    otpUpdateMany.mockResolvedValue({ count: 1 });
    userFindUnique
      .mockResolvedValueOnce({ phoneE164: null })
      .mockResolvedValueOnce({ id: 'other-user' });
    const { verifyAccountPhoneOtp } = await import('./phone-link-service');
    const result = await verifyAccountPhoneOtp('user-a', '09121234567', code);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.status).toBe(409);
    expect(userUpdate).not.toHaveBeenCalled();
  });
});