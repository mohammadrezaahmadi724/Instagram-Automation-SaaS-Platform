import { getRedis } from './redis';

export type SmsProvider = {
  sendOtp(phoneE164: string, code: string): Promise<void>;
};

/** Staging VPS: APP_ENV=development allows console OTP under `next start` (NODE_ENV=production). */
export function stagingAuthBypass() {
  return process.env.APP_ENV === 'development';
}

export function testHelperEnabled() {
  if (process.env.OTP_TEST_HELPER !== '1') return false;
  return process.env.NODE_ENV !== 'production' || stagingAuthBypass();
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
  if (process.env.NODE_ENV !== 'production') return true;
  return stagingAuthBypass();
}

export function consoleSmsProvider(): SmsProvider {
  return {
    async sendOtp(phoneE164, code) {
      if (!consoleSmsAllowed()) {
        throw new Error('sms provider is unavailable');
      }
      await rememberTestCode(phoneE164, code);
      console.info(`otp console delivery for ${phoneE164}: ${code}`);
    },
  };
}

export function smsProvider(): SmsProvider {
  if (consoleSmsAllowed()) {
    return consoleSmsProvider();
  }
  return {
    async sendOtp() {
      throw new Error('sms provider is unavailable');
    },
  };
}
