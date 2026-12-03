export type SmsCapabilities = {
  pattern: boolean;
  balance: boolean;
  deliveryReport: boolean;
  inbound: boolean;
};

export type SmsAdapterId =
  | 'kavenegar'
  | 'melipayamak'
  | 'smsir'
  | 'ippanel'
  | 'ghasedak'
  | 'generic_http';

export type SendTextInput = {
  toE164: string;
  text: string;
  line?: string | null;
};

export type PatternParam = {
  name: string;
  value: string;
  type: 'string' | 'number';
};

export type SendPatternInput = {
  toE164: string;
  template: string;
  /** @deprecated prefer params — kept for kavenegar token slots */
  tokens?: string[];
  params?: PatternParam[];
  line?: string | null;
};

export type SmsParamMapJson = Record<string, { param: string; type: 'string' | 'number' }>;

export type SendResult = {
  providerMessageId?: string;
  parts?: number;
  rawStatus?: string | number;
};

export type BalanceResult = {
  balance: string;
  raw?: unknown;
};

export type SmsAdapter = {
  id: SmsAdapterId;
  label: string;
  capabilities: SmsCapabilities;
  verified: boolean;
  sendText(input: SendTextInput): Promise<SendResult>;
  sendPattern?(input: SendPatternInput): Promise<SendResult>;
  balance?(): Promise<BalanceResult>;
};

export type SmsProviderRow = {
  id: string;
  adapter: SmsAdapterId;
  label: string;
  isActive: boolean;
  priority: number;
  useAsFallback: boolean;
  serviceLine: string | null;
  otpTemplate: string | null;
  settingsJson: Record<string, unknown>;
};

export type SmsCredentials = Record<string, string>;

export class SmsSendError extends Error {
  constructor(
    message: string,
    readonly options?: { retriable?: boolean; code?: string; providerId?: string },
  ) {
    super(message);
    this.name = 'SmsSendError';
  }

  get retriable() {
    return this.options?.retriable ?? false;
  }
}