import { afterEach, describe, expect, it } from 'vitest';
import {
  appEnv,
  nonProductionRuntime,
  otpConsoleLogIncludesCode,
  otpDiagnosticsEnabled,
  sessionCookieSecure,
} from './runtime-env';

const prev = { ...process.env };

afterEach(() => {
  process.env = { ...prev };
});

describe('sessionCookieSecure', () => {
  it('is false for http APP_URL in staging', () => {
    process.env.APP_ENV = 'staging';
    process.env.APP_URL = 'http://91.107.177.219:3000';
    expect(sessionCookieSecure()).toBe(false);
  });

  it('is true for https APP_URL in staging', () => {
    process.env.APP_ENV = 'staging';
    process.env.APP_URL = 'https://directora.example';
    expect(sessionCookieSecure()).toBe(true);
  });

  it('is false for http in production', () => {
    process.env.APP_ENV = 'production';
    process.env.APP_URL = 'http://legacy.invalid';
    expect(sessionCookieSecure()).toBe(false);
  });

  it('defaults secure when APP_URL missing in production', () => {
    process.env.APP_ENV = 'production';
    delete process.env.APP_URL;
    expect(sessionCookieSecure()).toBe(true);
  });
});

describe('appEnv', () => {
  it('recognizes staging', () => {
    process.env.APP_ENV = 'staging';
    expect(appEnv()).toBe('staging');
    expect(nonProductionRuntime()).toBe(true);
  });
});

describe('otpConsoleLogIncludesCode', () => {
  it('allows full code log in development and staging only', () => {
    process.env.APP_ENV = 'development';
    expect(otpConsoleLogIncludesCode()).toBe(true);
    expect(otpDiagnosticsEnabled()).toBe(true);
    process.env.APP_ENV = 'staging';
    expect(otpConsoleLogIncludesCode()).toBe(true);
    expect(otpDiagnosticsEnabled()).toBe(false);
    process.env.APP_ENV = 'production';
    expect(otpConsoleLogIncludesCode()).toBe(false);
    expect(otpDiagnosticsEnabled()).toBe(false);
  });
});