import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSmsIrAdapter } from '../src/adapters/smsir';
import { SmsSendError } from '../src/types';

describe('smsir adapter errors', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns sanitized API message on HTTP 400', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ status: 10, message: 'Invalid template id' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const adapter = createSmsIrAdapter({ apiKey: 'super-secret-key-value' }, true);
    if (!adapter.sendPattern) throw new Error('pattern expected');
    await expect(
      adapter.sendPattern({
        toE164: '+989121234567',
        template: '193453',
        params: [{ name: 'Code', value: '123456', type: 'string' }],
        line: '3000000000017',
      }),
    ).rejects.toMatchObject({
      message: 'Invalid template id',
      options: { code: '10' },
    });
    try {
      await adapter.sendPattern({
        toE164: '+989121234567',
        template: '193453',
        params: [{ name: 'Code', value: '123456', type: 'string' }],
        line: '3000000000017',
      });
    } catch (error) {
      expect(String((error as SmsSendError).message)).not.toContain('super-secret');
    }
  });
});