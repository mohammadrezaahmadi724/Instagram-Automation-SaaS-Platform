import { circuitOpen, recordSmsFailure, recordSmsSuccess } from './circuit-breaker';
import type { SendPatternInput, SendResult, SendTextInput, SmsAdapter } from './types';
import { SmsSendError } from './types';

export type DispatchTarget = {
  providerId: string;
  adapter: SmsAdapter;
  serviceLine: string | null;
  adsLine?: string | null;
  adsAutoAppendsOptOut?: boolean;
  otpTemplate: string | null;
  isPrimary: boolean;
};

export async function dispatchOtp(
  chain: DispatchTarget[],
  phoneE164: string,
  code: string,
): Promise<{ result: SendResult; providerId: string }> {
  const text = `دایرکتورا؛ کد ورود شما: ${code}؛ اعتبار ۲ دقیقه؛ این کد را به کسی ندهید.`;
  for (const target of chain) {
    if (circuitOpen(target.providerId)) continue;
    try {
      const result = await sendOtp(target, phoneE164, code, text);
      recordSmsSuccess(target.providerId);
      return { result, providerId: target.providerId };
    } catch (error) {
      const retriable = error instanceof SmsSendError ? error.retriable : true;
      recordSmsFailure(target.providerId);
      if (!retriable || target === chain[chain.length - 1]) throw error;
    }
  }
  throw new SmsSendError('ارسال پیامک ممکن نشد', { retriable: false });
}

async function sendOtp(
  target: DispatchTarget,
  phoneE164: string,
  code: string,
  text: string,
): Promise<SendResult> {
  const line = target.serviceLine;
  if (target.otpTemplate && target.adapter.capabilities.pattern && target.adapter.sendPattern) {
    const input: SendPatternInput = {
      toE164: phoneE164,
      template: target.otpTemplate,
      tokens: [code],
      line,
    };
    return target.adapter.sendPattern(input);
  }
  const input: SendTextInput = { toE164: phoneE164, text, line };
  return target.adapter.sendText(input);
}

export async function dispatchMarketingText(
  chain: DispatchTarget[],
  phoneE164: string,
  text: string,
): Promise<{ result: SendResult; providerId: string }> {
  for (const target of chain) {
    if (circuitOpen(target.providerId)) continue;
    const line = target.adsLine;
    if (!line) {
      throw new SmsSendError('خط تبلیغاتی تنظیم نشده است', { retriable: false, code: 'ads_line_missing' });
    }
    if (target.serviceLine && line === target.serviceLine) {
      throw new SmsSendError('پیامک تبلیغاتی نباید از خط خدماتی ارسال شود', {
        retriable: false,
        code: 'service_line_blocked',
      });
    }
    try {
      const result = await target.adapter.sendText({
        toE164: phoneE164,
        text,
        line,
      });
      recordSmsSuccess(target.providerId);
      return { result, providerId: target.providerId };
    } catch (error) {
      const retriable = error instanceof SmsSendError ? error.retriable : true;
      recordSmsFailure(target.providerId);
      if (!retriable || target === chain[chain.length - 1]) throw error;
    }
  }
  throw new SmsSendError('ارسال پیامک ممکن نشد', { retriable: false });
}

export async function dispatchText(
  chain: DispatchTarget[],
  phoneE164: string,
  text: string,
): Promise<{ result: SendResult; providerId: string }> {
  for (const target of chain) {
    if (circuitOpen(target.providerId)) continue;
    try {
      const result = await target.adapter.sendText({
        toE164: phoneE164,
        text,
        line: target.serviceLine,
      });
      recordSmsSuccess(target.providerId);
      return { result, providerId: target.providerId };
    } catch (error) {
      const retriable = error instanceof SmsSendError ? error.retriable : true;
      recordSmsFailure(target.providerId);
      if (!retriable || target === chain[chain.length - 1]) throw error;
    }
  }
  throw new SmsSendError('ارسال پیامک ممکن نشد', { retriable: false });
}