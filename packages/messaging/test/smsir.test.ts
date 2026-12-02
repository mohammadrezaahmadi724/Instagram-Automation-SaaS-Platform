import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSmsIrAdapter } from '../src/adapters/smsir';

describe('smsir adapter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends verify with templateId and Code parameter', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      expect(_url).toBe('https://api.sms.ir/v1/send/verify');
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      expect(body).toEqual({
        mobile: '9121234567',
        templateId: 100000,
        parameters: [{ name: 'Code', value: '654321' }],
      });
      const headers = init?.headers as Record<string, string>;
      expect(headers['x-api-key']).toBe('secret-api-key');
      return new Response(
        JSON.stringify({
          status: 1,
          message: 'موفق',
          data: { messageId: 89545112, cost: 1.0 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const adapter = createSmsIrAdapter({ apiKey: 'secret-api-key' }, true);
    if (!adapter.sendPattern) throw new Error('pattern capability expected');
    const result = await adapter.sendPattern({
      toE164: '+989121234567',
      template: '100000',
      tokens: ['654321'],
      line: null,
    });
    expect(result.providerMessageId).toBe('89545112');
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('sends bulk text for test messages', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      expect(body.lineNumber).toBe(30004505000017);
      expect(body.messageText).toBe('پیام آزمایشی');
      expect(body.mobiles).toEqual(['9121234567']);
      return new Response(
        JSON.stringify({
          status: 1,
          message: 'موفق',
          data: { packId: 'pack', messageIds: [1], cost: 1 },
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const adapter = createSmsIrAdapter({ apiKey: 'secret-api-key' }, true);
    const result = await adapter.sendText({
      toE164: '+989121234567',
      text: 'پیام آزمایشی',
      line: '30004505000017',
    });
    expect(result.providerMessageId).toBe('1');
  });
});