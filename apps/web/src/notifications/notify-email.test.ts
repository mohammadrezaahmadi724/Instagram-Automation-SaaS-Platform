import { beforeEach, describe, expect, it, vi } from 'vitest';

const findManySuper = vi.fn();
const findUniqueUser = vi.fn();
const emitNotification = vi.fn();

vi.mock('@directora/db', () => ({
  getPrisma: () => ({
    user: { findMany: findManySuper, findUnique: findUniqueUser },
    membership: { findMany: vi.fn() },
  }),
}));

vi.mock('./emit-notification', () => ({ emitNotification }));
vi.mock('@directora/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@directora/core')>();
  return { ...actual };
});

describe('notifyEmail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = 'postgres://local/test';
    emitNotification.mockResolvedValue({ ok: true, id: '1' });
  });

  it('account.suspended sends to inactive user email', async () => {
    const { notifyEmail } = await import('./notify-email');
    const result = await notifyEmail({
      eventKey: 'account.suspended',
      toEmail: 'blocked@example.com',
      vars: { dateFa: '۱۴۰۴/۰۱/۰۱' },
      dedupeKey: 'account.suspended:email:u1:day',
    });
    expect(result.ok).toBe(true);
    expect(emitNotification).toHaveBeenCalledWith(
      expect.objectContaining({ toEmail: 'blocked@example.com' }),
    );
  });

  it('skips when no email', async () => {
    findUniqueUser.mockResolvedValue({ email: null, isActive: true });
    const { notifyEmail } = await import('./notify-email');
    const result = await notifyEmail({ eventKey: 'billing.receipt_submitted', userId: 'u1' });
    expect(result).toEqual({ ok: true, skipped: 'no_email' });
  });
});