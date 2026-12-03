export type {
  BalanceResult,
  SendPatternInput,
  SendResult,
  SendTextInput,
  SmsAdapter,
  SmsAdapterId,
  SmsCapabilities,
  SmsCredentials,
  SmsProviderRow,
} from './types';
export { SmsSendError } from './types';
export { maskPhoneE164 } from './mask-phone';
export { sanitizeSmsErrorMessage } from './sanitize';
export { assertSafeSmsUrl } from './ssrf';
export { fetchWithLimits } from './http-fetch';
export {
  circuitOpen,
  recordSmsFailure,
  recordSmsSuccess,
  resetCircuitState,
} from './circuit-breaker';
export { adapterCatalog, buildSmsAdapter, smsAdapterImplemented } from './adapters/registry';
export type { GenericHttpSettings } from './adapters/generic-http';
export {
  dispatchOtp,
  mergeOtpTemplates,
  dispatchMarketingText,
  dispatchTemplate,
  dispatchText,
  SmsTemplateMissingError,
  type DispatchTarget,
  type ProviderEventTemplate,
} from './dispatcher';
export {
  SMS_VAR_MAX_LEN,
  buildPatternParams,
  patternParamsToTokens,
  truncateSmsVar,
  type SmsParamMapEntry,
} from './sms-pattern-params';
export type {
  EmailAdapter,
  EmailAdapterId,
  EmailCredentials,
  EmailProviderRow,
  EmailSendInput,
} from './email/types';
export { EmailSendError } from './email/types';
export { renderNotificationTemplate } from './email/render-template';
export { buildNotificationEmail, type BuildNotificationEmailTemplate } from './email/build-notification-email';
export { renderEmailLayout, type RenderEmailLayoutInput, type EmailLayoutCta } from './email/layout';
export { heading, paragraph, infoRows, callout, mutedNote } from './email/blocks';
export { maskEmail, sanitizeEmailErrorMessage } from './email/sanitize';
export { emailAdapterCatalog, buildEmailAdapter, emailAdapterImplemented } from './email/adapters/registry';
export { processEmailSend, type ProcessEmailContext, type StoredEmailPayload } from './email/process-outbound';