import { buildEmailAdapter } from './adapters/registry';
import type { ConsoleEmailHook } from './adapters/console';
import { EmailSendError, type EmailCredentials, type EmailProviderRow } from './types';
import { sanitizeEmailErrorMessage } from './sanitize';

export type StoredEmailPayload = {
  toEmail: string;
  subject: string;
  html: string;
  text: string;
};

export type ProcessEmailContext = {
  provider: EmailProviderRow;
  credentials: EmailCredentials;
  payload: StoredEmailPayload;
  consoleHook?: ConsoleEmailHook;
};

export async function processEmailSend(ctx: ProcessEmailContext) {
  const adapter = ctx.consoleHook
    ? buildEmailAdapter(ctx.provider, ctx.credentials, { consoleHook: ctx.consoleHook })
    : buildEmailAdapter(ctx.provider, ctx.credentials);
  try {
    const result = await adapter.send({
      to: ctx.payload.toEmail,
      subject: ctx.payload.subject,
      html: ctx.payload.html,
      text: ctx.payload.text,
      fromEmail: ctx.provider.fromEmail,
      fromName: ctx.provider.fromName,
      replyTo: ctx.provider.replyTo,
    });
    return { ok: true as const, providerMessageId: result.providerMessageId ?? null };
  } catch (error) {
    if (error instanceof EmailSendError) {
      return {
        ok: false as const,
        retriable: error.retriable,
        code: error.options?.code ?? 'send_failed',
        message: sanitizeEmailErrorMessage(error.message),
      };
    }
    const message = error instanceof Error ? error.message : 'send_failed';
    return {
      ok: false as const,
      retriable: true,
      code: 'send_failed',
      message: sanitizeEmailErrorMessage(message),
    };
  }
}