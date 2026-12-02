import { describe, expect, test } from 'vitest';
import { outboundPlainText, readFollowUpConfig, resolveRuleOutbound } from '../src/rule-outbound';

describe('resolveRuleOutbound', () => {
  test('FORM merges prompt and quick replies', () => {
    const payload = resolveRuleOutbound({
      ruleKind: 'FORM',
      replyText: 'سلام',
      replyButtons: [],
      ruleConfigJson: { steps: [{ prompt: 'نام؟', quickReplies: ['علی'] }] },
    });
    expect(payload.kind).toBe('text');
    const text = outboundPlainText(payload, '');
    expect(text).toContain('سلام');
    expect(text).toContain('نام؟');
  });

  test('SHOWCASE returns generic template', () => {
    const payload = resolveRuleOutbound({
      ruleKind: 'SHOWCASE',
      replyText: 'fallback',
      replyButtons: [],
      ruleConfigJson: {
        generic: {
          title: 'محصول',
          subtitle: 'توضیح',
          imageUrl: 'https://example.com/a.jpg',
          buttons: [{ title: 'خرید', url: 'https://example.com/buy' }],
        },
      },
    });
    expect(payload.kind).toBe('generic');
  });

  test('readFollowUpConfig respects enabled flag', () => {
    expect(readFollowUpConfig(null)).toBeNull();
    expect(
      readFollowUpConfig({ followUp: { enabled: true, text: 'hi', delaySeconds: 120 } })?.delaySeconds,
    ).toBe(120);
  });
});