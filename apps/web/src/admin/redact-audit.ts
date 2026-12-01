const sensitive = /(token|secret|password|apikey|api_key|hash|otp|code)/i;

export function redactForAudit(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => redactForAudit(item));
  if (!value || typeof value !== 'object') return value;
  const output: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (sensitive.test(key)) {
      output[key] = '[redacted]';
    } else if (typeof val === 'object' && val !== null) {
      output[key] = redactForAudit(val);
    } else {
      output[key] = val;
    }
  }
  return output;
}