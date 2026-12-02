import { InstagramApiError } from './errors';
import { genericMessageBody, messageBody, type ReplyButton } from './messages';

export type GenericShowcase = {
  title: string;
  subtitle?: string;
  imageUrl?: string;
  buttons: { title: string; url: string }[];
};

export type DirectMessagePayload =
  | { kind: 'text'; message: ReturnType<typeof messageBody> }
  | { kind: 'generic'; message: ReturnType<typeof genericMessageBody> };

function postbackButtons(labels: string[]): ReplyButton[] {
  return labels.slice(0, 3).flatMap((title, index) => {
    const trimmed = title.trim().slice(0, 20);
    if (!trimmed) return [];
    return [{ type: 'postback' as const, title: trimmed, payload: `form_step_${index + 1}` }];
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

export function resolveRuleOutbound(input: {
  ruleKind: string;
  replyText: string;
  replyButtons: ReplyButton[];
  ruleConfigJson: unknown;
}): DirectMessagePayload {
  const baseText = input.replyText.trim();
  const config = asRecord(input.ruleConfigJson);

  if (input.ruleKind === 'FORM') {
    const steps = config?.steps;
    const first =
      Array.isArray(steps) && steps[0] && typeof steps[0] === 'object'
        ? (steps[0] as { prompt?: string; quickReplies?: string[] })
        : null;
    const prompt = typeof first?.prompt === 'string' ? first.prompt.trim() : '';
    const text = [baseText, prompt].filter(Boolean).join('\n\n');
    const quick = Array.isArray(first?.quickReplies)
      ? first.quickReplies.filter((item): item is string => typeof item === 'string')
      : [];
    const buttons = postbackButtons(quick.length ? quick : ['ادامه']);
    try {
      return { kind: 'text', message: messageBody(text, buttons) };
    } catch (error) {
      if (error instanceof InstagramApiError) return { kind: 'text', message: messageBody(baseText || text, []) };
      throw error;
    }
  }

  if (input.ruleKind === 'SHOWCASE') {
    const generic = asRecord(config?.generic);
    const title = typeof generic?.title === 'string' ? generic.title.trim() : 'ویترین';
    const subtitle = typeof generic?.subtitle === 'string' ? generic.subtitle.trim() : undefined;
    const imageUrl = typeof generic?.imageUrl === 'string' ? generic.imageUrl.trim() : undefined;
    const rawButtons = Array.isArray(generic?.buttons) ? generic.buttons : [];
    const buttons = rawButtons.flatMap((item) => {
      if (!item || typeof item !== 'object') return [];
      const row = item as { title?: string; url?: string };
      if (typeof row.title !== 'string' || typeof row.url !== 'string') return [];
      return [{ title: row.title.trim(), url: row.url.trim() }];
    });
    try {
      const showcase = {
        title,
        buttons,
        ...(subtitle ? { subtitle } : {}),
        ...(imageUrl ? { imageUrl } : {}),
      };
      return {
        kind: 'generic',
        message: genericMessageBody(showcase),
      };
    } catch {
      return { kind: 'text', message: messageBody(baseText || title, input.replyButtons) };
    }
  }

  if (input.ruleKind === 'PAYMENT') {
    const payment = asRecord(config?.payment);
    const note = typeof payment?.note === 'string' ? payment.note.trim() : '';
    const text = [baseText, note].filter(Boolean).join('\n\n');
    return { kind: 'text', message: messageBody(text, input.replyButtons) };
  }

  return { kind: 'text', message: messageBody(baseText, input.replyButtons) };
}

export type FollowUpConfig = {
  enabled: boolean;
  delaySeconds: number;
  text: string;
};

export function outboundPlainText(payload: DirectMessagePayload, fallback: string): string {
  const message = payload.message as {
    text?: string;
    attachment?: { payload?: { text?: string } };
  };
  if (typeof message.text === 'string' && message.text.trim()) return message.text;
  const attached = message.attachment?.payload?.text;
  if (typeof attached === 'string' && attached.trim()) return attached;
  return fallback;
}

export function readFollowUpConfig(ruleConfigJson: unknown): FollowUpConfig | null {
  const config = asRecord(ruleConfigJson);
  const followUp = asRecord(config?.followUp);
  if (!followUp || followUp.enabled !== true) return null;
  const text = typeof followUp.text === 'string' ? followUp.text.trim() : '';
  if (!text) return null;
  const delaySeconds =
    typeof followUp.delaySeconds === 'number' && followUp.delaySeconds > 0
      ? Math.min(followUp.delaySeconds, 20 * 60 * 60)
      : 3600;
  return { enabled: true, delaySeconds, text };
}