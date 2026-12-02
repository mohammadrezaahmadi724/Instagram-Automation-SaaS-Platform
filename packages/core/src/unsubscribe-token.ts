import { createHmac, timingSafeEqual } from 'node:crypto';

export type UnsubscribePayload = {
  userId?: string;
  email?: string;
  phoneE164?: string;
  channel: 'EMAIL' | 'SMS';
  purpose: 'ONBOARDING' | 'MARKETING';
};

function b64Url(data: Buffer) {
  return data.toString('base64url');
}

function fromB64Url(value: string) {
  return Buffer.from(value, 'base64url');
}

export function signUnsubscribeToken(payload: UnsubscribePayload, secret: string) {
  const body = b64Url(Buffer.from(JSON.stringify(payload), 'utf8'));
  const sig = createHmac('sha256', secret).update(body).digest();
  return `${body}.${b64Url(sig)}`;
}

export function verifyUnsubscribeToken(token: string, secret: string): UnsubscribePayload | null {
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', secret).update(body).digest();
  const actual = fromB64Url(sig);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const parsed = JSON.parse(fromB64Url(body).toString('utf8')) as UnsubscribePayload;
    if (!parsed.channel || !parsed.purpose) return null;
    return parsed;
  } catch {
    return null;
  }
}