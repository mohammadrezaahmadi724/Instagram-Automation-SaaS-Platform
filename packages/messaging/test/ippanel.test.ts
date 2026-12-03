import { afterEach, describe, expect, it, vi } from 'vitest';
import { createIppanelAdapter } from '../src/adapters/ippanel';

describe('ippanel adapter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('preserves leading digits as string when type is string', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      expect(body.params).toEqual({ code: '012345' });
      return new Response(
        JSON.stringify({
          data: { message_outbox_ids: [1] },
          meta: { status: true, message: 'ok', message_code: '200-1' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    const adapter = createIppanelAdapter({ apiKey: 'token' }, true, { otpParamName: 'code' });
    if (!adapter.sendPattern) throw new Error('pattern expected');
    await adapter.sendPattern({
      toE164: '+989121234567',
      template: 'p',
      params: [{ name: 'code', value: '012345', type: 'string' }],
      line: '+983000505',
    });
  });

  it('sends leading-zero OTP as string when type is number', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      expect(body.params).toEqual({ code: '012345' });
      return new Response(
        JSON.stringify({
          data: { message_outbox_ids: [2] },
          meta: { status: true, message: 'ok', message_code: '200-1' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    const adapter = createIppanelAdapter({ apiKey: 'token' }, true, { otpParamName: 'code' });
    if (!adapter.sendPattern) throw new Error('pattern expected');
    await adapter.sendPattern({
      toE164: '+989121234567',
      template: 'p',
      params: [{ name: 'code', value: '012345', type: 'number' }],
      line: '+983000505',
    });
  });

  it('sends pattern with numeric code param', async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      expect(body.sending_type).toBe('pattern');
      expect(body.params).toEqual({ code: 654321 });
      expect(body.code).toBe('pattern-code-xyz');
      return new Response(
        JSON.stringify({
          data: { message_outbox_ids: [99] },
          meta: { status: true, message: 'ok', message_code: '200-1' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const adapter = createIppanelAdapter({ apiKey: 'secret-token' }, true);
    if (!adapter.sendPattern) throw new Error('pattern capability expected');
    const result = await adapter.sendPattern({
      toE164: '+989121234567',
      template: 'pattern-code-xyz',
      params: [{ name: 'code', value: '654321', type: 'number' }],
      line: '+983000505',
    });
    expect(result.providerMessageId).toBe('99');
    expect(fetchMock).toHaveBeenCalledOnce();
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.headers).toMatchObject({
      Authorization: 'secret-token',
    });
  });
});