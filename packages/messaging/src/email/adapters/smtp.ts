import nodemailer from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport/index.js';
import { EmailSendError, type EmailAdapter, type EmailCredentials, type EmailSendInput, type EmailSendResult } from '../types';

export type SmtpSettings = {
  host: string;
  port: number;
  secure?: boolean;
};

export function createSmtpEmailAdapter(
  credentials: EmailCredentials,
  settings: SmtpSettings,
): EmailAdapter {
  const transport = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure ?? settings.port === 465,
    auth: credentials.user
      ? { user: credentials.user, pass: credentials.pass ?? '' }
      : undefined,
  } satisfies SMTPTransport.Options);

  return {
    id: 'smtp',
    label: 'SMTP',
    async send(input: EmailSendInput): Promise<EmailSendResult> {
      try {
        const from = input.fromName
          ? { name: input.fromName, address: input.fromEmail }
          : input.fromEmail;
        const info = await transport.sendMail({
          from,
          to: input.to,
          replyTo: input.replyTo ?? undefined,
          subject: input.subject,
          html: input.html,
          text: input.text,
        });
        return { providerMessageId: info.messageId };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'smtp_send_failed';
        const authFailed =
          /\b535\b/.test(message) ||
          /BadCredentials/i.test(message) ||
          /Username and Password not accepted/i.test(message);
        throw new EmailSendError(message, {
          retriable: authFailed ? false : true,
          code: authFailed ? 'smtp_auth' : 'smtp_error',
        });
      }
    },
  };
}