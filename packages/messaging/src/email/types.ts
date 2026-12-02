export type EmailAdapterId = 'smtp' | 'console' | 'resend';

export type EmailSendInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  fromEmail: string;
  fromName?: string | null;
  replyTo?: string | null;
};

export type EmailSendResult = {
  providerMessageId?: string;
};

export type EmailAdapter = {
  id: EmailAdapterId;
  label: string;
  send(input: EmailSendInput): Promise<EmailSendResult>;
};

export type EmailProviderRow = {
  id: string;
  adapter: EmailAdapterId;
  label: string;
  isActive: boolean;
  priority: number;
  useAsFallback: boolean;
  fromEmail: string;
  fromName: string | null;
  replyTo: string | null;
  settingsJson: Record<string, unknown>;
};

export type EmailCredentials = Record<string, string>;

export class EmailSendError extends Error {
  constructor(
    message: string,
    readonly options?: { retriable?: boolean; code?: string },
  ) {
    super(message);
    this.name = 'EmailSendError';
  }

  get retriable() {
    return this.options?.retriable ?? false;
  }
}