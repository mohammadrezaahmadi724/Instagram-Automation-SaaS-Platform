import type { PatternParam } from './types';

export type SmsParamMapEntry = {
  param: string;
  type: 'string' | 'number';
};

export const SMS_VAR_MAX_LEN = 25;

export function truncateSmsVar(value: string, maxLen = SMS_VAR_MAX_LEN): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen - 1)}…`;
}

export function buildPatternParams(
  vars: Record<string, string>,
  paramMap: Record<string, SmsParamMapEntry>,
): PatternParam[] {
  const out: PatternParam[] = [];
  for (const [varName, mapping] of Object.entries(paramMap)) {
    const raw = vars[varName] ?? '';
    const value = truncateSmsVar(raw);
    out.push({ name: mapping.param, value, type: mapping.type });
  }
  return out;
}

export function patternParamsToTokens(params: PatternParam[]): string[] {
  return params.map((item) => item.value);
}