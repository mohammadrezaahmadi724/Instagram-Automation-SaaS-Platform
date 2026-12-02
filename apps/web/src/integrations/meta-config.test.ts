import { beforeEach, describe, expect, it } from 'vitest';
import { classifyEnvValue } from '../admin/meta-status';
import { getMetaConfig, invalidateMetaConfigCache, metaOAuthReady } from './meta-config';

describe('getMetaConfig', () => {
  beforeEach(() => {
    invalidateMetaConfigCache();
  });

  it('reads app id and secret from env when db empty', async () => {
    const env = {
      META_APP_ID: '123456789012345',
      META_APP_SECRET: 'test_secret_xxxx',
      META_WEBHOOK_VERIFY_TOKEN: 'verify_token_xxxxxxxxxxxxxxxx',
      APP_URL: 'http://127.0.0.1:3000',
    } as unknown as NodeJS.ProcessEnv;
    const config = await getMetaConfig(env);
    expect(config.appId).toBe('123456789012345');
    expect(config.appSecret).toBe('test_secret_xxxx');
    expect(config.sources.appId).toBe('env');
    expect(config.sources.appSecret).toBe('env');
    expect(config.oauthRedirectUri).toContain('/api/instagram/oauth/callback');
    expect(await metaOAuthReady(env)).toBe(true);
  });

  it('treats placeholder env as missing', async () => {
    const env = {
      META_APP_ID: 'REPLACE_ME',
      META_APP_SECRET: 'test_secret_xxxx',
    } as unknown as NodeJS.ProcessEnv;
    expect(classifyEnvValue(env.META_APP_ID)).toBe('placeholder');
    const config = await getMetaConfig(env);
    expect(config.appId).toBeNull();
    expect(config.sources.appId).toBe('none');
  });
});