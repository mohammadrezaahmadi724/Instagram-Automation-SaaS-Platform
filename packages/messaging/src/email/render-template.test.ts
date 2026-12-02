import { describe, expect, it } from 'vitest';
import { renderNotificationTemplate } from './render-template';

describe('renderNotificationTemplate', () => {
  it('replaces vars', () => {
    const out = renderNotificationTemplate('سلام {{displayName}}', { displayName: 'ممد' });
    expect(out).toBe('سلام ممد');
  });

  it('escapes html when requested', () => {
    const out = renderNotificationTemplate('{{x}}', { x: '<b>' }, { html: true });
    expect(out).toBe('&lt;b&gt;');
  });
});