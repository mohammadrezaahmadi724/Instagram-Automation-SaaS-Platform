import { describe, expect, it } from 'vitest';
import { readMetaAdminStatus } from './meta-service';
import {
  appUrlUsesHttps,
  buildMetaUrls,
  classifyEnvValue,
  compareOAuthRedirectUri,
  hostKindFromAppUrl,
  metaOAuthConfigured,
  sensitiveVarStates,
} from './meta-status';

describe('meta-status', () => {
  it('builds callback URLs from APP_URL with or without trailing slash', () => {
    expect(buildMetaUrls('https://app.example.com/')).toEqual({
      oauthRedirect: 'https://app.example.com/api/instagram/oauth/callback',
      webhook: 'https://app.example.com/api/webhooks/instagram',
      deauthorize: 'https://app.example.com/api/instagram/deauthorize',
      dataDeletion: 'https://app.example.com/api/instagram/data-deletion',
      privacy: 'https://app.example.com/privacy',
      terms: 'https://app.example.com/terms',
      dataDeletionInstructions: 'https://app.example.com/data-deletion',
    });
    const withPort = buildMetaUrls('http://127.0.0.1:3000');
    expect(withPort.webhook).toBe('http://127.0.0.1:3000/api/webhooks/instagram');
  });

  it('classifies host kind and https', () => {
    expect(hostKindFromAppUrl('http://127.0.0.1:3000')).toBe('localhost');
    expect(hostKindFromAppUrl('http://91.107.177.219:3000')).toBe('ip');
    expect(hostKindFromAppUrl('https://directora.ir')).toBe('domain');
    expect(appUrlUsesHttps('https://directora.ir')).toBe(true);
    expect(appUrlUsesHttps('http://directora.ir')).toBe(false);
  });

  it('classifies env values without exposing secrets in status JSON', async () => {
    const env = {
      APP_URL: 'https://example.com',
      META_APP_ID: 'sentinel-app-id',
      META_APP_SECRET: 'sentinel-app-secret',
      META_WEBHOOK_VERIFY_TOKEN: 'sentinel-verify',
      META_OAUTH_REDIRECT_URI: 'https://example.com/api/instagram/oauth/callback',
      ENCRYPTION_KEY: 'REPLACE_64_HEX',
      ENCRYPTION_KEY_ID: 'v1',
      NODE_ENV: 'test',
      INSTAGRAM_API_MODE: 'mock',
    } as NodeJS.ProcessEnv;

    expect(classifyEnvValue(env.META_APP_SECRET)).toBe('set');
    expect(classifyEnvValue(env.ENCRYPTION_KEY)).toBe('placeholder');
    expect(sensitiveVarStates(env).META_APP_SECRET).toBe('set');
    expect(metaOAuthConfigured(env)).toBe(true);
    const appUrl = env.APP_URL ?? '';
    expect(
      compareOAuthRedirectUri(env.META_OAUTH_REDIRECT_URI, buildMetaUrls(appUrl).oauthRedirect),
    ).toBe('match');

    const json = JSON.stringify(await readMetaAdminStatus(env));
    expect(json).not.toContain('sentinel-app-id');
    expect(json).not.toContain('sentinel-app-secret');
    expect(json).not.toContain('sentinel-verify');
  });
});