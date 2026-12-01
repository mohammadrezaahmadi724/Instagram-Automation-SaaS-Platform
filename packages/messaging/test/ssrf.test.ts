import { describe, expect, it } from 'vitest';
import { assertSafeSmsUrl } from '../src/ssrf';

describe('assertSafeSmsUrl', () => {
  it('rejects localhost', async () => {
    await expect(
      assertSafeSmsUrl('http://localhost/send', { isProduction: false, requireHttpsInProduction: true }),
    ).rejects.toThrow();
  });

  it('rejects private ip literal', async () => {
    await expect(
      assertSafeSmsUrl('http://127.0.0.1/send', { isProduction: false, requireHttpsInProduction: true }),
    ).rejects.toThrow();
  });

  it('allows public https', async () => {
    await expect(
      assertSafeSmsUrl('https://api.kavenegar.com/v1/test/sms/send.json', {
        isProduction: true,
        requireHttpsInProduction: true,
      }),
    ).resolves.toBeUndefined();
  });
});