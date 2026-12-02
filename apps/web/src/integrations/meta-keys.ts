export const META_INTEGRATION_PROVIDER = 'meta' as const;

export const META_SETTING_KEYS = {
  appId: 'app_id',
  appSecret: 'app_secret',
  webhookVerifyToken: 'webhook_verify_token',
  oauthRedirectUri: 'oauth_redirect_uri',
} as const;

export type MetaSettingKey = (typeof META_SETTING_KEYS)[keyof typeof META_SETTING_KEYS];