/**
 * Configurable HTTP SMS gateway (Super Admin only). SSRF checks run before each request.
 */
import { assertSafeSmsUrl } from '../ssrf';
import { fetchWithLimits } from '../http-fetch';
import { sanitizeSmsErrorMessage } from '../sanitize';
import type { SendPatternInput, SendResult, SendTextInput, SmsAdapter } from '../types';
import { SmsSendError } from '../types';

export type GenericHttpSettings = {
  method: 'GET' | 'POST';
  url: string;
  headers?: Record<string, string>;
  bodyTemplate?: string;
  contentType?: 'json' | 'form';
  successHttpMin?: number;
  successHttpMax?: number;
  successJsonPath?: string;
  successJsonEquals?: string;
  messageIdJsonPath?: string;
};

type TemplateVars = Record<string, string>;

function interpolate(template: string, vars: TemplateVars) {
  return template.replace(/\{\{(\w+(?:\.\w+)?)\}\}/g, (_, key: string) => {
    if (key.startsWith('secret.')) {
      const name = key.slice('secret.'.length);
      return vars[`secret.${name}`] ?? '';
    }
    return vars[key] ?? '';
  });
}

function readJsonPath(data: unknown, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = data;
  for (const part of parts) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function buildBody(
  settings: GenericHttpSettings,
  vars: TemplateVars,
): { body?: string; contentType?: string } {
  if (!settings.bodyTemplate) return {};
  const rendered = interpolate(settings.bodyTemplate, vars);
  if (settings.contentType === 'form') {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(JSON.parse(rendered) as Record<string, string>)) {
      params.set(key, value);
    }
    return { body: params.toString(), contentType: 'application/x-www-form-urlencoded' };
  }
  return { body: rendered, contentType: 'application/json' };
}

export function createGenericHttpAdapter(
  settings: GenericHttpSettings,
  secrets: TemplateVars,
  options: { isProduction: boolean; verified: boolean },
): SmsAdapter {
  const secretValues = Object.values(secrets);
  return {
    id: 'generic_http',
    label: 'HTTP عمومی',
    verified: options.verified,
    capabilities: { pattern: true, balance: false, deliveryReport: false, inbound: false },
    async sendText(input: SendTextInput): Promise<SendResult> {
      return send(settings, secrets, options, {
        to: input.toE164,
        text: input.text,
        sender: input.line ?? '',
        code: '',
        template: '',
      });
    },
    async sendPattern(input: SendPatternInput): Promise<SendResult> {
      return send(settings, secrets, options, {
        to: input.toE164,
        text: (input.params ?? []).map((p) => p.value).join(' ') || (input.tokens ?? []).join(' '),
        sender: input.line ?? '',
        code: input.params?.[0]?.value ?? input.tokens?.[0] ?? '',
        template: input.template,
      });
    },
  };

  async function send(
    cfg: GenericHttpSettings,
    varsBase: TemplateVars,
    runtime: { isProduction: boolean },
    vars: TemplateVars,
  ): Promise<SendResult> {
    const url = interpolate(cfg.url, { ...varsBase, ...vars });
    await assertSafeSmsUrl(url, { isProduction: runtime.isProduction, requireHttpsInProduction: true });
    const { body, contentType } = buildBody(cfg, { ...varsBase, ...vars });
    const headers: Record<string, string> = {};
    if (cfg.headers) {
      for (const [key, value] of Object.entries(cfg.headers)) {
        headers[key] = interpolate(value, { ...varsBase, ...vars });
      }
    }
    if (contentType) headers['content-type'] = contentType;
    const response = await fetchWithLimits(url, {
      method: cfg.method,
      headers,
      ...(body !== undefined ? { body } : {}),
    });
    const text = await response.text();
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }
    const min = cfg.successHttpMin ?? 200;
    const max = cfg.successHttpMax ?? 299;
    const okHttp = response.status >= min && response.status <= max;
    let okJson = true;
    if (cfg.successJsonPath) {
      const actual = readJsonPath(json, cfg.successJsonPath);
      okJson = String(actual) === (cfg.successJsonEquals ?? 'true');
    }
    if (!okHttp || !okJson) {
      throw new SmsSendError(sanitizeSmsErrorMessage(text || response.statusText, secretValues), {
        retriable: response.status >= 500,
      });
    }
    const messageId = cfg.messageIdJsonPath
      ? String(readJsonPath(json, cfg.messageIdJsonPath) ?? '')
      : undefined;
    return {
      ...(messageId ? { providerMessageId: messageId } : {}),
      rawStatus: response.status,
    };
  }
}