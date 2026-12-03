import { renderEmailLayout, type EmailLayoutCta } from './layout';
import { renderNotificationTemplate } from './render-template';

export type BuildNotificationEmailTemplate = {
  subject: string;
  preheader?: string;
  bodyHtml: string;
  bodyText: string;
  ctaLabel?: string;
};

const TEXT_FOOTER =
  '\n\n—\nدایرکتورا\ndirectora.ir\ninfo@directora.ir\nاین ایمیل خدماتی است و به‌دلیل فعالیت در حساب شما ارسال شده است.';

function normalizedAppUrl(appUrl: string) {
  return appUrl.replace(/\/$/, '');
}

function safeActionUrl(appUrl: string, actionUrl: string | undefined) {
  if (!actionUrl?.trim()) return null;
  const base = normalizedAppUrl(appUrl);
  if (!actionUrl.startsWith(base + '/') && actionUrl !== base) return null;
  return actionUrl;
}

export function buildNotificationEmail(input: {
  template: BuildNotificationEmailTemplate;
  vars: Record<string, string>;
  appUrl: string;
  variant: 'user' | 'admin';
}): { subject: string; bodyHtml: string; bodyText: string } {
  const vars = { ...input.vars };
  if (!vars.ctaLabel && input.template.ctaLabel) {
    vars.ctaLabel = input.template.ctaLabel;
  }

  const subject = renderNotificationTemplate(input.template.subject, vars);
  const preheaderRaw = input.template.preheader
    ? renderNotificationTemplate(input.template.preheader, vars)
    : undefined;
  const innerBody = renderNotificationTemplate(input.template.bodyHtml, vars, { html: true });
  const bodyTextCore = renderNotificationTemplate(input.template.bodyText, vars);

  let cta: EmailLayoutCta | undefined;
  const action = safeActionUrl(input.appUrl, vars.actionUrl);
  const label = (vars.ctaLabel || input.template.ctaLabel || '').trim();
  if (action && label) {
    cta = { href: action, label };
  }

  const bodyHtml = renderEmailLayout({
    appUrl: input.appUrl,
    variant: input.variant,
    bodyHtml: innerBody,
    ...(preheaderRaw ? { preheaderHtml: preheaderRaw } : {}),
    ...(cta ? { cta } : {}),
  });

  let bodyText = bodyTextCore;
  if (action && label && !bodyTextCore.includes(action)) {
    bodyText += `\n\n${label}: ${action}`;
  }
  if (!bodyText.includes('directora.ir')) {
    bodyText += TEXT_FOOTER;
  }

  return { subject, bodyHtml, bodyText };
}