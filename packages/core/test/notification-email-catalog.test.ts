import { describe, expect, it } from 'vitest';
import { defaultEmailTemplates } from '../src/notification-templates-default.js';
import { notificationEvents } from '../src/notification-events.js';
import { smsEvents } from '../src/sms-events.js';

const EXTRA = new Set(['auth.verify_email', 'auth.password_reset']);
const FORBIDDEN = new Set(['auth.otp']);

function extractVars(text: string): string[] {
  const set = new Set<string>();
  for (const m of text.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)) set.add(m[1]!);
  return [...set];
}

function allTemplateText(tpl: (typeof defaultEmailTemplates)[string]) {
  return [tpl.subject, tpl.preheader ?? '', tpl.bodyHtml, tpl.bodyText, tpl.ctaLabel ?? ''].join('\n');
}

describe('notification email catalog', () => {
  it('has 21 email templates; auth.otp deliberately excluded (OTP is SMS-only)', () => {
    const smsKeys = smsEvents.map((e) => e.key).filter((k) => !FORBIDDEN.has(k));
    const expected = new Set([...smsKeys, ...EXTRA]);
    expect(Object.keys(defaultEmailTemplates).sort()).toEqual([...expected].sort());
    expect(defaultEmailTemplates['auth.otp']).toBeUndefined();
    expect(notificationEvents.some((e) => e.key === 'auth.otp')).toBe(false);
    expect(Object.keys(defaultEmailTemplates)).toHaveLength(21);
    expect(notificationEvents).toHaveLength(21);
  });

  it('every sms event except auth.otp has notificationEvents entry and template', () => {
    for (const sms of smsEvents) {
      if (sms.key === 'auth.otp') continue;
      expect(notificationEventByKey(sms.key)).toBeTruthy();
      expect(defaultEmailTemplates[sms.key]).toBeTruthy();
    }
  });

  it('template vars are subset of allowedVars plus brandName, actionUrl, ctaLabel', () => {
    const global = new Set(['brandName', 'actionUrl', 'ctaLabel']);
    for (const def of notificationEvents) {
      const tpl = defaultEmailTemplates[def.key];
      expect(tpl).toBeTruthy();
      const allowed = new Set([...def.allowedVars, ...global]);
      const vars = extractVars(allTemplateText(tpl!));
      expect(vars.every((v) => allowed.has(v))).toBe(true);
      expect(tpl!.subject.trim().length).toBeGreaterThan(0);
      expect(tpl!.bodyText.trim().length).toBeGreaterThan(0);
      const blob = allTemplateText(tpl!).toLowerCase();
      expect(blob).not.toContain('kitline');
      expect(blob).not.toContain('لغو11');
      expect(tpl!.bodyHtml.toLowerCase()).not.toContain('<script');
      expect(tpl!.bodyHtml).not.toMatch(/\bhref\s*=/i);
      expect(tpl!.bodyHtml).not.toMatch(/https?:\/\//i);
    }
  });

  it('seed must not upsert email_templates from defaults', async () => {
    const seedSrc = await import('node:fs/promises').then((fs) =>
      fs.readFile(new URL('../../db/prisma/seed.ts', import.meta.url), 'utf8'),
    );
    expect(seedSrc).not.toMatch(/prisma\.emailTemplate\.upsert/);
    expect(seedSrc).toMatch(/email_templates فقط override عمدی/);
  });
});

function notificationEventByKey(key: string) {
  return notificationEvents.find((e) => e.key === key) ?? null;
}