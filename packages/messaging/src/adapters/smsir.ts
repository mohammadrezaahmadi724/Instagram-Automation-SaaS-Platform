/**
 * SMS.ir REST API — https://sms.ir/web-service/ ، https://sms.ir/rest-api/
 * Verify OTP: POST https://api.sms.ir/v1/send/verify (mobile, templateId, parameters)
 * Bulk text: POST https://api.sms.ir/v1/send/bulk (lineNumber, messageText, mobiles)
 * Credit: GET https://api.sms.ir/v1/credit — header x-api-key
 */
import { fetchWithLimits } from '../http-fetch';
import { sanitizeSmsErrorMessage } from '../sanitize';
import type { BalanceResult, SendPatternInput, SendResult, SendTextInput, SmsAdapter } from '../types';
import { SmsSendError } from '../types';

const API_ROOT = 'https://api.sms.ir/v1';

export type SmsIrCreds = { apiKey: string };

export type SmsIrSettings = {
  /** نام پارامتر قالب Verify؛ مطابق کلید در پنل (بدون #) — مثال رسمی: Code */
  otpParamName?: string;
};

function apiKey(creds: SmsIrCreds) {
  const key = creds.apiKey?.trim();
  if (!key) throw new SmsSendError('کلید API پیامک SMS.ir تنظیم نشده است');
  return key;
}

function toIranMobile(e164: string) {
  let digits = e164.trim().replace(/\s/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('98')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (!/^\d{10}$/.test(digits)) {
    throw new SmsSendError('شماره موبایل برای SMS.ir نامعتبر است', { retriable: false });
  }
  return digits;
}

function parseEnvelope(body: unknown, secrets: string[]): SendResult {
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  const status = record?.status;
  if (status !== 1) {
    const message =
      typeof record?.message === 'string' ? record.message : 'ارسال پیامک SMS.ir ناموفق بود';
    const code =
      typeof status === 'number' || typeof status === 'string' ? String(status) : 'smsir_failed';
    throw new SmsSendError(sanitizeSmsErrorMessage(message, secrets), {
      retriable: false,
      code,
    });
  }
  const data = record?.data;
  if (data && typeof data === 'object') {
    const row = data as Record<string, unknown>;
    if (typeof row.messageId === 'number' || typeof row.messageId === 'string') {
      return { providerMessageId: String(row.messageId), rawStatus: status };
    }
    const ids = row.messageIds;
    const first = Array.isArray(ids) ? ids.find((id) => typeof id === 'number' && id > 0) : undefined;
    if (first !== undefined) {
      return { providerMessageId: String(first), rawStatus: status };
    }
  }
  return { rawStatus: status };
}

async function postJson(
  path: string,
  creds: SmsIrCreds,
  payload: Record<string, unknown>,
  secrets: string[],
): Promise<SendResult> {
  const key = apiKey(creds);
  const response = await fetchWithLimits(`${API_ROOT}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'text/plain',
      'x-api-key': key,
    },
    body: JSON.stringify(payload),
  });
  const json = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    if (json && typeof json === 'object') {
      const record = json as Record<string, unknown>;
      const message = typeof record.message === 'string' ? record.message.trim() : '';
      if (message) {
        const statusCode =
          typeof record.status === 'number' || typeof record.status === 'string'
            ? String(record.status)
            : String(response.status);
        throw new SmsSendError(sanitizeSmsErrorMessage(message, secrets), {
          retriable: response.status >= 500,
          code: statusCode,
        });
      }
    }
    throw new SmsSendError(`خطای شبکهٔ SMS.ir (${response.status})`, {
      retriable: response.status >= 500,
      code: String(response.status),
    });
  }
  try {
    return parseEnvelope(json, secrets);
  } catch (error) {
    if (error instanceof SmsSendError) throw error;
    throw new SmsSendError(sanitizeSmsErrorMessage(String(error), secrets));
  }
}

function parseLineNumber(line: string | null | undefined, secrets: string[]) {
  const raw = line?.trim();
  if (!raw) throw new SmsSendError('شماره خط SMS.ir تنظیم نشده است', { retriable: false });
  const digits = raw.replace(/\D/g, '');
  const asNumber = Number(digits);
  if (!Number.isSafeInteger(asNumber) || asNumber <= 0) {
    throw new SmsSendError(sanitizeSmsErrorMessage('شماره خط SMS.ir نامعتبر است', secrets), {
      retriable: false,
    });
  }
  return asNumber;
}

export function createSmsIrAdapter(
  creds: SmsIrCreds,
  verified: boolean,
  settings: SmsIrSettings = {},
): SmsAdapter {
  const secrets = [creds.apiKey];
  const otpParam = settings.otpParamName?.trim() || 'Code';

  return {
    id: 'smsir',
    label: 'SMS.ir',
    verified,
    capabilities: { pattern: true, balance: true, deliveryReport: false, inbound: false },
    async sendText(input: SendTextInput): Promise<SendResult> {
      const lineNumber = parseLineNumber(input.line, secrets);
      const mobile = toIranMobile(input.toE164);
      return postJson(
        '/send/bulk',
        creds,
        {
          lineNumber,
          messageText: input.text,
          mobiles: [mobile],
        },
        secrets,
      );
    },
    async sendPattern(input: SendPatternInput): Promise<SendResult> {
      if (!input.template?.trim()) {
        throw new SmsSendError('شناسه قالب OTP در SMS.ir تنظیم نشده است', { retriable: false });
      }
      const templateId = Number(input.template.trim().replace(/\D/g, ''));
      if (!Number.isSafeInteger(templateId) || templateId <= 0) {
        throw new SmsSendError('شناسه قالب OTP باید عدد صحیح باشد', { retriable: false });
      }
      const mobile = toIranMobile(input.toE164);
      const parameters =
        input.params && input.params.length > 0
          ? input.params.map((item) => ({ name: item.name, value: item.value }))
          : [{ name: otpParam, value: (input.tokens?.[0] ?? '').trim() }];
      if (parameters.some((item) => !item.value)) {
        throw new SmsSendError('مقدار پارامتر قالب خالی است', { retriable: false });
      }
      return postJson(
        '/send/verify',
        creds,
        {
          mobile,
          templateId,
          parameters,
        },
        secrets,
      );
    },
    async balance(): Promise<BalanceResult> {
      const key = apiKey(creds);
      const response = await fetchWithLimits(`${API_ROOT}/credit`, {
        method: 'GET',
        headers: { accept: 'text/plain', 'x-api-key': key },
      });
      const json = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (!response.ok) {
        throw new SmsSendError('دریافت اعتبار SMS.ir ناموفق بود', { retriable: response.status >= 500 });
      }
      if (json.status !== 1) {
        const message = typeof json.message === 'string' ? json.message : 'دریافت اعتبار ناموفق بود';
        throw new SmsSendError(sanitizeSmsErrorMessage(message, secrets), { retriable: false });
      }
      const credit = json.data;
      return {
        balance: typeof credit === 'number' || typeof credit === 'string' ? String(credit) : 'نامشخص',
        raw: json,
      };
    },
  };
}