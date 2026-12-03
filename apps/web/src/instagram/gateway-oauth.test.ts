import { beforeEach, describe, expect, it, vi } from 'vitest';

const upsert = vi.fn();
const update = vi.fn();
const subscribe = vi.fn();

vi.mock('@directora/db', () => ({
  getPrisma: () => ({
    instagramAccount: {
      upsert,
      update,
      findFirst: vi.fn().mockResolvedValue(null),
      count: vi.fn().mockResolvedValue(0),
    },
    subscription: {
      findFirst: vi.fn().mockResolvedValue({
        plan: { maxInstagramAccounts: 5 },
        status: 'ACTIVE',
        endsAt: new Date(Date.now() + 86_400_000),
      }),
    },
  }),
}));

vi.mock('../auth/redis', () => ({
  getRedis: vi.fn().mockResolvedValue({
    getdel: vi
      .fn()
      .mockResolvedValue(JSON.stringify({ workspaceId: 'ws-1', userId: 'user-1' })),
  }),
}));

vi.mock('../integrations/meta-config', () => ({
  getMetaConfig: vi.fn().mockResolvedValue({
    appId: 'app',
    appSecret: 'secret',
    oauthRedirectUri: 'https://app.example/api/instagram/oauth/callback',
  }),
}));

vi.mock('@directora/instagram', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@directora/instagram')>();
  return {
    ...actual,
    createInstagramApi: () => ({
      exchangeCodeForShortLivedToken: vi.fn().mockResolvedValue({ accessToken: 'short', expiresIn: 3600 }),
      exchangeShortLivedForLongLivedToken: vi
        .fn()
        .mockResolvedValue({ accessToken: 'long-token', expiresIn: 5_000_000 }),
      fetchInstagramProfile: vi.fn().mockResolvedValue({
        userId: '1789',
        username: 'shop',
        name: 'Shop',
        profilePictureUrl: null,
        accountType: 'BUSINESS',
        followersCount: 100,
      }),
      subscribeAppToWebhooks: subscribe,
    }),
    resolveInstagramMode: () => 'mock' as const,
  };
});

describe('finishInstagramOauth webhook subscribe', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.DATABASE_URL = 'postgres://local/test';
    process.env.ENCRYPTION_KEY = 'a'.repeat(64);
    process.env.ENCRYPTION_KEY_ID = 'k1';
    upsert.mockResolvedValue({ id: 'acc-1' });
    update.mockResolvedValue({});
  });

  it('sets webhookSubscribed when subscribe succeeds', async () => {
    subscribe.mockResolvedValue({ success: true });
    const { finishInstagramOauth } = await import('./gateway');
    const result = await finishInstagramOauth('state', 'code');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.webhookSubscribeOk).toBe(true);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { webhookSubscribed: true },
      }),
    );
  });

  it('keeps ACTIVE and webhookSubscribed false when subscribe fails', async () => {
    subscribe.mockRejectedValue(new Error('network'));
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { finishInstagramOauth } = await import('./gateway');
    const result = await finishInstagramOauth('state', 'code');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.webhookSubscribeOk).toBe(false);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { webhookSubscribed: false },
      }),
    );
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ status: 'ACTIVE' }),
        update: expect.objectContaining({ status: 'ACTIVE' }),
      }),
    );
    const logged = errorSpy.mock.calls.map((c) => JSON.stringify(c)).join(' ');
    expect(logged).not.toContain('long-token');
    errorSpy.mockRestore();
  });
});