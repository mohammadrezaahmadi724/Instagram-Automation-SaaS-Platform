import { appEnv, nonProductionRuntime, otpConsoleLogIncludesCode } from './runtime-env';
import { getRedis } from './redis';

export class SmsNotConfiguredError extends Error {
  constructor() {
    super('ارسال پیامک تنظیم نشده است');
    this.name = 'SmsNotConfiguredError';
  }
}

export type SmsProvider = {
  sendOtp(phoneE164: string, code: string): Promise<void>;
};

/** @deprecated use nonProductionRuntime */
export function stagingAuthBypass() {
  return nonProductionRuntime();
}

export function testHelperEnabled() {
  if (process.env.OTP_TEST_HELPER !== '1') return false;
  if (appEnv() === 'production') return false;
  return process.env.NODE_ENV !== 'production' || nonProductionRuntime();
}

export async function rememberTestCode(phoneE164: string, code: string) {
  if (!testHelperEnabled()) return;
  const client = await getRedis().catch(() => null);
  if (!client) return;
  await client.set(`otp:test:${phoneE164}`, code, 'EX', 120);
}

export async function readTestCode(phoneE164: string) {
  if (!testHelperEnabled()) return null;
  const client = await getRedis().catch(() => null);
  if (!client) return null;
  return client.get(`otp:test:${phoneE164}`);
}

function consoleSmsAllowed() {
  if (process.env.SMS_PROVIDER !== 'console') return false;
  if (appEnv() === 'production') return false;
  if (process.env.NODE_ENV !== 'production') return true;
  return nonProductionRuntime();
}

export function consoleSmsProvider(): SmsProvider {
  return {
    async sendOtp(phoneE164, code) {
      if (!consoleSmsAllowed()) {
        if (appEnv() === 'production' && process.env.SMS_PROVIDER === 'console') {
          throw new Error('SMS_PROVIDER=console is not allowed in production');
        }
        throw new Error('sms provider is unavailable');
      }
      await rememberTestCode(phoneE164, code);
      if (otpConsoleLogIncludesCode()) {
        console.info(`otp console delivery for ${phoneE164}: ${code}`);
      } else {
        console.info(`otp console delivery for ${phoneE164}`);
      }
    },
  };
}

/** DB/env provider chain first, then console (non-production), else not configured. */
export async function resolveSmsProvider(): Promise<SmsProvider> {
  if (consoleSmsAllowed()) return consoleSmsProvider();
  const runtime = await import('../messaging/sms-runtime');
  if (await runtime.hasActiveSmsProvider()) {
    return {
      async sendOtp(phoneE164, code) {
        await runtime.sendOtpThroughDispatcher(phoneE164, code);
      },
    };
  }
  return {
    async sendOtp() {
      if (appEnv() === 'production' && process.env.SMS_PROVIDER === 'console') {
        throw new Error('SMS_PROVIDER=console is not allowed in production');
      }
      throw new SmsNotConfiguredError();
    },
  };
}
