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
export { dispatchOtp, dispatchText, type DispatchTarget } from './dispatcher';