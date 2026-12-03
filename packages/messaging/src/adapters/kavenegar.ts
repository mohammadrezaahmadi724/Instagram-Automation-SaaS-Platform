/**
 * Kavenegar REST API — https://kavenegar.com/rest.html
 * verify/lookup for OTP templates; sms/send for plain text; account/info for balance.
 */
import { fetchWithLimits } from '../http-fetch';
import { sanitizeSmsErrorMessage } from '../sanitize';
import type { BalanceResult, SendPatternInput, SendResult, SendTextInput, SmsAdapter } from '../types';
import { SmsSendError } from '../types';

type KavenegarCreds = { apiKey: string };

function baseUrl(apiKey: string) {
  return `https://api.kavenegar.com/v1/${encodeURIComponent(apiKey)}`;
}

function parseEntry(body: unknown): SendResult {
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  const returnObj =
    record?.return && typeof record.return === 'object'
      ? (record.return as Record<string, unknown>)
      : null;
  const status = returnObj?.status;
  if (status !== 200 && status !== '200') {
    const message =
      typeof returnObj?.message === 'string' ? returnObj.message : 'ارسال پیامک ناموفق بود';
    throw new SmsSendError(sanitizeSmsErrorMessage(message), { retriable: Number(status) >= 500 });
  }
  const entries = record?.entries;
  const first = Array.isArray(entries) ? entries[0] : null;
  const messageId =
    first && typeof first === 'object' && first !== null && 'messageid' in first
      ? String((first as { messageid: unknown }).messageid)
      : undefined;
  return {
    ...(messageId ? { providerMessageId: messageId } : {}),
    rawStatus: status,
  };
}

export function createKavenegarAdapter(creds: KavenegarCreds, verified: boolean): SmsAdapter {
  const secrets = [creds.apiKey];
  return {
    id: 'kavenegar',
    label: 'کاوه‌نگار',
    verified,
    capabilities: { pattern: true, balance: true, deliveryReport: false, inbound: false },
    async sendText(input: SendTextInput): Promise<SendResult> {
      const url = new URL(`${baseUrl(creds.apiKey)}/sms/send.json`);
      url.searchParams.set('receptor', input.toE164.replace('+', ''));
      url.searchParams.set('message', input.text);
      if (input.line) url.searchParams.set('sender', input.line);
      const response = await fetchWithLimits(url.toString());
      const json = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        throw new SmsSendError('خطای شبکهٔ کاوه‌نگار', { retriable: response.status >= 500 });
      }
      try {
        return parseEntry(json);
      } catch (error) {
        if (error instanceof SmsSendError) throw error;
        throw new SmsSendError(sanitizeSmsErrorMessage(String(error), secrets));
      }
    },
    async sendPattern(input: SendPatternInput): Promise<SendResult> {
      const url = new URL(`${baseUrl(creds.apiKey)}/verify/lookup.json`);
      url.searchParams.set('receptor', input.toE164.replace('+', ''));
      url.searchParams.set('template', input.template);
      const tokens =
        input.params && input.params.length > 0
          ? input.params.map((item) => item.value)
          : (input.tokens ?? []);
      tokens.forEach((token, index) => {
        url.searchParams.set(index === 0 ? 'token' : `token${index + 1}`, token);
      });
      if (input.line) url.searchParams.set('sender', input.line);
      const response = await fetchWithLimits(url.toString());
      const json = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        throw new SmsSendError('خطای شبکهٔ کاوه‌نگار', { retriable: response.status >= 500 });
      }
      try {
        return parseEntry(json);
      } catch (error) {
        if (error instanceof SmsSendError) throw error;
        throw new SmsSendError(sanitizeSmsErrorMessage(String(error), secrets));
      }
    },
    async balance(): Promise<BalanceResult> {
      const url = `${baseUrl(creds.apiKey)}/account/info.json`;
      const response = await fetchWithLimits(url);
      const json = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      const entry =
        json.entries && Array.isArray(json.entries) ? (json.entries[0] as Record<string, unknown>) : null;
      const remain =
        entry && typeof entry.remaincredit === 'number'
          ? String(entry.remaincredit)
          : typeof entry?.remaincredit === 'string'
            ? entry.remaincredit
            : 'نامشخص';
      return { balance: remain, raw: json };
    },
  };
}