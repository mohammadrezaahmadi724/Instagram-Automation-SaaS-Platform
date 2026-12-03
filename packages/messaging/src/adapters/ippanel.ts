/**
 * IPPanel Edge API — https://ippanelcom.github.io/Edge-Document/docs/send/
 * Pattern OTP: POST /api/send with sending_type pattern; param `code` as integer per pattern definition.
 */
import { fetchWithLimits } from '../http-fetch';
import { sanitizeSmsErrorMessage } from '../sanitize';
import type { BalanceResult, SendPatternInput, SendResult, SendTextInput, SmsAdapter } from '../types';
import { SmsSendError } from '../types';

const DEFAULT_BASE = 'https://edge.ippanel.com/v1';

export type IppanelCreds = { apiKey: string };

export type IppanelSettings = {
  baseUrl?: string;
  /** نام متغیر عددی OTP در پترن؛ پیش‌فرض code */
  otpParamName?: string;
};

function baseUrl(settings: IppanelSettings | undefined) {
  const raw = settings?.baseUrl?.trim() || DEFAULT_BASE;
  return raw.replace(/\/$/, '');
}

function authToken(creds: IppanelCreds) {
  const token = creds.apiKey?.trim();
  if (!token) throw new SmsSendError('توکن IPPanel تنظیم نشده است');
  return token;
}

function normalizeRecipient(e164: string) {
  const trimmed = e164.trim();
  if (trimmed.startsWith('+')) return trimmed;
  if (trimmed.startsWith('00')) return `+${trimmed.slice(2)}`;
  return `+${trimmed}`;
}

function parseSendResponse(body: unknown, secrets: string[]): SendResult {
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  const meta =
    record?.meta && typeof record.meta === 'object' ? (record.meta as Record<string, unknown>) : null;
  const ok = meta?.status === true;
  if (!ok) {
    const message =
      typeof meta?.message === 'string' ? meta.message : 'ارسال پیامک IPPanel ناموفق بود';
    const errOpts: { retriable: boolean; code?: string } = { retriable: false };
    if (typeof meta?.message_code === 'string') errOpts.code = meta.message_code;
    throw new SmsSendError(sanitizeSmsErrorMessage(message, secrets), errOpts);
  }
  const data =
    record?.data && typeof record.data === 'object' ? (record.data as Record<string, unknown>) : null;
  const ids = data?.message_outbox_ids;
  const first = Array.isArray(ids) ? ids[0] : undefined;
  return {
    ...(first !== undefined ? { providerMessageId: String(first) } : {}),
    rawStatus: 'ok',
  };
}

async function postJson(
  url: string,
  token: string,
  payload: Record<string, unknown>,
  secrets: string[],
): Promise<SendResult> {
  const response = await fetchWithLimits(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Authorization: token,
    },
    body: JSON.stringify(payload),
  });
  const json = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    if (json && typeof json === 'object') {
      const record = json as Record<string, unknown>;
      const meta =
        record.meta && typeof record.meta === 'object' ? (record.meta as Record<string, unknown>) : null;
      if (typeof meta?.message === 'string' && meta.message.trim()) {
        const errOpts: { retriable: boolean; code?: string } = { retriable: response.status >= 500 };
        if (typeof meta.message_code === 'string') errOpts.code = meta.message_code;
        throw new SmsSendError(sanitizeSmsErrorMessage(meta.message.trim(), secrets), errOpts);
      }
    }
    throw new SmsSendError(`خطای شبکهٔ IPPanel (${response.status})`, {
      retriable: response.status >= 500,
      code: String(response.status),
    });
  }
  try {
    return parseSendResponse(json, secrets);
  } catch (error) {
    if (error instanceof SmsSendError) throw error;
    throw new SmsSendError(sanitizeSmsErrorMessage(String(error), secrets));
  }
}

function resolveIppanelParams(
  input: SendPatternInput,
  defaultParam: string,
  secrets: string[],
): Record<string, string | number> {
  const params = input.params ?? [];
  if (params.length > 0) {
    const out: Record<string, string | number> = {};
    for (const item of params) {
      if (item.type === 'number') {
        const digits = item.value.replace(/\D/g, '');
        if (!digits) {
          throw new SmsSendError('مقدار عددی پترن نامعتبر است', { retriable: false });
        }
        if (digits.length > 1 && digits.startsWith('0')) {
          out[item.name] = digits;
        } else {
          const asNumber = Number(digits);
          if (!Number.isSafeInteger(asNumber)) {
            throw new SmsSendError(sanitizeSmsErrorMessage('مقدار عددی پترن خارج از محدوده است', secrets), {
              retriable: false,
            });
          }
          out[item.name] = asNumber;
        }
      } else {
        out[item.name] = item.value;
      }
    }
    return out;
  }
  const codeToken = input.tokens?.[0] ?? '';
  const digits = codeToken.replace(/\D/g, '');
  if (!digits) {
    throw new SmsSendError('کد OTP برای پترن عددی نامعتبر است', { retriable: false });
  }
  const asNumber = Number(digits);
  if (!Number.isSafeInteger(asNumber)) {
    throw new SmsSendError(sanitizeSmsErrorMessage('کد OTP خارج از محدودهٔ عددی است', secrets), {
      retriable: false,
    });
  }
  return { [defaultParam]: asNumber };
}

export function createIppanelAdapter(
  creds: IppanelCreds,
  verified: boolean,
  settings: IppanelSettings = {},
): SmsAdapter {
  const secrets = [creds.apiKey];
  const root = baseUrl(settings);
  const otpParam = settings.otpParamName?.trim() || 'code';

  return {
    id: 'ippanel',
    label: 'فراز اس‌ام‌اس (IPPanel)',
    verified,
    capabilities: { pattern: true, balance: true, deliveryReport: false, inbound: false },
    async sendText(input: SendTextInput): Promise<SendResult> {
      const from = input.line?.trim();
      if (!from) throw new SmsSendError('شماره فرستنده (خط خدماتی) تنظیم نشده است', { retriable: false });
      return postJson(
        `${root}/api/send`,
        authToken(creds),
        {
          sending_type: 'webservice',
          from_number: from,
          message: input.text,
          recipients: [normalizeRecipient(input.toE164)],
        },
        secrets,
      );
    },
    async sendPattern(input: SendPatternInput): Promise<SendResult> {
      const from = input.line?.trim();
      if (!from) throw new SmsSendError('شماره فرستنده (خط خدماتی) تنظیم نشده است', { retriable: false });
      if (!input.template?.trim()) {
        throw new SmsSendError('کد پترن IPPanel تنظیم نشده است', { retriable: false });
      }
      const params = resolveIppanelParams(input, otpParam, secrets);
      return postJson(
        `${root}/api/send`,
        authToken(creds),
        {
          sending_type: 'pattern',
          from_number: from,
          code: input.template.trim(),
          recipients: [normalizeRecipient(input.toE164)],
          params,
        },
        secrets,
      );
    },
    async balance(): Promise<BalanceResult> {
      const response = await fetchWithLimits(`${root}/api/payment/credit/mine`, {
        method: 'GET',
        headers: { Authorization: authToken(creds) },
      });
      const json = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (!response.ok) {
        throw new SmsSendError('دریافت اعتبار IPPanel ناموفق بود', { retriable: response.status >= 500 });
      }
      const data = json.data && typeof json.data === 'object' ? (json.data as Record<string, unknown>) : null;
      const credit =
        typeof data?.credit === 'number' || typeof data?.credit === 'string'
          ? String(data.credit)
          : typeof data?.balance === 'number' || typeof data?.balance === 'string'
            ? String(data.balance)
            : 'نامشخص';
      return { balance: credit, raw: json };
    },
  };
}