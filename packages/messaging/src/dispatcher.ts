import { buildPatternParams, patternParamsToTokens, type SmsParamMapEntry } from './sms-pattern-params';
import { circuitOpen, recordSmsFailure, recordSmsSuccess } from './circuit-breaker';
import type { PatternParam, SendPatternInput, SendResult, SendTextInput, SmsAdapter } from './types';
import { SmsSendError } from './types';

export type DispatchTarget = {
  providerId: string;
  adapter: SmsAdapter;
  serviceLine: string | null;
  adsLine?: string | null;
  adsAutoAppendsOptOut?: boolean;
  /** Legacy fallback when no SmsTemplate row */
  otpTemplate: string | null;
  otpParamMap?: Record<string, SmsParamMapEntry>;
  isPrimary: boolean;
};

export type ProviderEventTemplate = {
  providerId: string;
  providerTemplateId: string;
  paramMap: Record<string, SmsParamMapEntry>;
};

export class SmsTemplateMissingError extends SmsSendError {
  constructor() {
    super('قالب پیامک برای این رویداد تنظیم نشده است', {
      retriable: false,
      code: 'no_template',
    });
  }
}

function sendPattern(
  target: DispatchTarget,
  phoneE164: string,
  providerTemplateId: string,
  vars: Record<string, string>,
  paramMap: Record<string, SmsParamMapEntry>,
): Promise<SendResult> {
  if (!target.adapter.sendPattern || !target.adapter.capabilities.pattern) {
    throw new SmsSendError('این درگاه از پترن پشتیبانی نمی‌کند', { retriable: false, code: 'no_pattern' });
  }
  const params: PatternParam[] = buildPatternParams(vars, paramMap);
  const input: SendPatternInput = {
    toE164: phoneE164,
    template: providerTemplateId,
    params,
    tokens: patternParamsToTokens(params),
    line: target.serviceLine,
  };
  return target.adapter.sendPattern(input);
}

export async function dispatchTemplate(
  chain: DispatchTarget[],
  phoneE164: string,
  templates: ProviderEventTemplate[],
  vars: Record<string, string>,
): Promise<{ result: SendResult; providerId: string }> {
  const byProvider = new Map(templates.map((item) => [item.providerId, item]));
  let lastError: unknown;
  for (const target of chain) {
    if (circuitOpen(target.providerId)) continue;
    const tpl = byProvider.get(target.providerId);
    if (!tpl?.providerTemplateId?.trim()) continue;
    try {
      const result = await sendPattern(target, phoneE164, tpl.providerTemplateId.trim(), vars, tpl.paramMap);
      recordSmsSuccess(target.providerId);
      return { result, providerId: target.providerId };
    } catch (error) {
      lastError = withProviderId(error, target.providerId);
      recordSmsFailure(target.providerId);
      const retriable = error instanceof SmsSendError ? error.retriable : true;
      if (!retriable && target !== chain[chain.length - 1]) continue;
      if (target === chain[chain.length - 1]) throw lastError;
    }
  }
  if (lastError) throw lastError;
  throw new SmsTemplateMissingError();
}

function otpParamMapDefault(target: DispatchTarget): Record<string, SmsParamMapEntry> {
  if (target.otpParamMap && Object.keys(target.otpParamMap).length > 0) return target.otpParamMap;
  const adapter = target.adapter.id;
  if (adapter === 'smsir') return { code: { param: 'Code', type: 'string' } };
  return { code: { param: 'code', type: 'number' } };
}

/** Event rows from `sms_templates` win; else per-target `otpTemplate` on the provider row. */
export function mergeOtpTemplates(
  chain: DispatchTarget[],
  incoming?: ProviderEventTemplate[],
): ProviderEventTemplate[] {
  const byProvider = new Map(
    (incoming ?? [])
      .filter((row) => row.providerTemplateId?.trim())
      .map((row) => [row.providerId, row]),
  );
  const merged: ProviderEventTemplate[] = [];
  for (const target of chain) {
    const fromDb = byProvider.get(target.providerId);
    if (fromDb) {
      merged.push(fromDb);
      continue;
    }
    if (target.otpTemplate?.trim()) {
      merged.push({
        providerId: target.providerId,
        providerTemplateId: target.otpTemplate.trim(),
        paramMap: otpParamMapDefault(target),
      });
    }
  }
  return merged;
}

function withProviderId(error: unknown, providerId: string): unknown {
  if (!(error instanceof SmsSendError)) return error;
  if (error.options?.providerId) return error;
  return new SmsSendError(error.message, {
    ...error.options,
    providerId,
  });
}

export async function dispatchOtp(
  chain: DispatchTarget[],
  phoneE164: string,
  code: string,
  options: {
    templates?: ProviderEventTemplate[];
    isProduction: boolean;
    /** @deprecated OTP never uses plain-text fallback; kept for call-site compatibility */
    allowConsoleText?: boolean;
  },
): Promise<{ result: SendResult; providerId: string }> {
  void options.allowConsoleText;
  const vars = { code };
  const templates = mergeOtpTemplates(chain, options.templates);
  if (templates.length === 0) {
    throw new SmsTemplateMissingError();
  }
  try {
    return await dispatchTemplate(chain, phoneE164, templates, vars);
  } catch (error) {
    const last =
      error instanceof SmsSendError && error.options?.providerId
        ? error
        : (() => {
            const lastTarget = chain[chain.length - 1];
            return lastTarget ? withProviderId(error, lastTarget.providerId) : error;
          })();
    throw last;
  }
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