import { beforeEach, describe, expect, it, vi } from 'vitest';

const findUniqueTemplate = vi.fn();
const findUniqueSetting = vi.fn();
const findUniqueDedupe = vi.fn();
const findUniqueSuppression = vi.fn();
const createMessage = vi.fn();
const createInapp = vi.fn();

vi.mock('@directora/db', () => ({
  getPrisma: () => ({
    emailTemplate: { findUnique: findUniqueTemplate },
    notificationEventSetting: { findUnique: findUniqueSetting },
    emailMessage: { findUnique: findUniqueDedupe, create: createMessage },
    emailSuppression: { findUnique: findUniqueSuppression },
    inAppNotification: { create: createInapp },
  }),
}));

vi.mock('../messaging/email-queue', () => ({
  enqueueEmailOutbound: vi.fn().mockResolvedValue(true),
}));

vi.mock('../config/app-url', () => ({
  resolvePublicAppUrl: () => 'https://app.example',
}));

describe('emitNotification layout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = 'postgres://local/test';
    findUniqueSetting.mockResolvedValue(null);
    findUniqueDedupe.mockResolvedValue(null);
    findUniqueSuppression.mockResolvedValue(null);
    createMessage.mockResolvedValue({ id: 'msg-1' });
  });

  it('ignores inactive DB template and uses code default with layout', async () => {
    findUniqueTemplate.mockResolvedValue({
      isActive: false,
      subject: 'قدیمی',
      bodyHtml: '<p>قدیمی</p>',
      bodyText: 'قدیمی',
    });
    const { emitNotification } = await import('./emit-notification');
    const result = await emitNotification({
      eventKey: 'auth.verify_email',
      toEmail: 'user@example.com',
      vars: { displayName: 'کاربر', actionUrl: 'https://app.example/verify-email?token=abc' },
    });
    expect(result.ok).toBe(true);
    const data = createMessage.mock.calls[0]?.[0]?.data;
    expect(data.bodyHtml).toContain('lang="fa"');
    expect(data.bodyHtml).toContain('/brand/directora-logo.png');
    expect(data.bodyHtml).toContain('کاربر');
    expect(data.bodyHtml).not.toContain('قدیمی');
  });

  it('unknown_event unchanged', async () => {
    const { emitNotification } = await import('./emit-notification');
    const result = await emitNotification({
      eventKey: 'nope',
      toEmail: 'a@b.c',
    });
    expect(result).toEqual({ ok: false, reason: 'unknown_event' });
  });
});