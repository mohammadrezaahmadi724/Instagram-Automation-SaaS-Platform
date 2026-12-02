export type AppEnvProfile = 'development' | 'staging' | 'production';

export function appEnv(): AppEnvProfile {
  const raw = process.env.APP_ENV?.trim();
  if (raw === 'development' || raw === 'staging' || raw === 'production') return raw;
  if (process.env.NODE_ENV === 'production') return 'production';
  return 'development';
}

/** development and staging: relaxed OTP, console SMS, test helper. */
export function nonProductionRuntime() {
  const env = appEnv();
  return env === 'development' || env === 'staging';
}

/** Session cookie Secure follows APP_URL protocol (HTTPS → Secure). */
export function sessionCookieSecure() {
  const appUrl = process.env.APP_URL?.trim() ?? '';
  if (appUrl.startsWith('https://')) return true;
  if (appUrl.startsWith('http://')) return false;
  return appEnv() === 'production';
}

/** Verbose verifyOtp errors — local development only. */
export function otpDiagnosticsEnabled() {
  return appEnv() === 'development';
}

/** Console SMS may log the OTP code (never in production). */
export function otpConsoleLogIncludesCode() {
  const env = appEnv();
  return env === 'development' || env === 'staging';
}

/** Mock Instagram connect/webhook tools — staging e2e with `next start`, never real production. */
export function mockInstagramToolsEnabled() {
  return (
    nonProductionRuntime() &&
    process.env.INSTAGRAM_API_MODE !== 'live' &&
    process.env.OTP_TEST_HELPER === '1'
  );
}