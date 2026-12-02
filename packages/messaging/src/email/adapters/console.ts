import type { EmailAdapter, EmailSendInput, EmailSendResult } from '../types';

export type ConsoleEmailHook = (input: EmailSendInput) => Promise<void> | void;

export function createConsoleEmailAdapter(hook?: ConsoleEmailHook): EmailAdapter {
  return {
    id: 'console',
    label: 'Console (dev)',
    async send(input: EmailSendInput): Promise<EmailSendResult> {
      await hook?.(input);
      return { providerMessageId: `console-${Date.now()}` };
    },
  };
}