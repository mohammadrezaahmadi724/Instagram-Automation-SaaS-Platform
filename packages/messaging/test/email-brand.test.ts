import { describe, expect, it } from 'vitest';
import { defaultEmailTemplates, notificationEvents } from '@directora/core';
import { buildNotificationEmail, renderEmailLayout } from '../src/index.js';

const sampleVars: Record<string, Record<string, string>> = {
  'auth.verify_email': { displayName: 'مریم', actionUrl: 'https://app.example/verify-email?token=x' },
  'billing.receipt_submitted': {
    workspaceName: 'فضای نمونه',
    amountToman: '۴۹۰',
    referenceCode: 'REF-1',
    actionUrl: 'https://app.example/app/billing',
  },
  contact: {
    subject: 'سؤال',
    name: '<script>alert(1)</script>',
    contact: '09120000000',
    preview: 'متن',
    actionUrl: 'https://app.example/admin/crm/contact-messages',
  },
};

describe('buildNotificationEmail / layout', () => {
  it('renders rtl, logo without anchor, preheader hidden, admin badge', () => {
    const appUrl = 'https://staging.directora.ir';
    const html = renderEmailLayout({
      appUrl,
      variant: 'admin',
      preheaderHtml: 'مخفی',
      bodyHtml: '<p>بدنه</p>',
      cta: { href: `${appUrl}/admin/receipts`, label: 'برو' },
    });
    expect(html).toContain('lang="fa"');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain(`${appUrl}/brand/directora-logo.png`);
    expect(html).not.toMatch(/<a[^>]+brand\/directora-logo/);
    expect(html).toContain('اعلان مدیریتی');
    expect(html).toContain('display:none');
    const firstHref = html.match(/href="([^"]+)"/)?.[1];
    expect(firstHref).toBe(`${appUrl}/admin/receipts`);
  });

  it('different appUrl changes logo src only', () => {
    const a = renderEmailLayout({ appUrl: 'https://a.test', variant: 'user', bodyHtml: 'x' });
    const b = renderEmailLayout({ appUrl: 'https://b.test', variant: 'user', bodyHtml: 'x' });
    expect(a).toContain('https://a.test/brand/directora-logo.png');
    expect(b).toContain('https://b.test/brand/directora-logo.png');
  });

  it('rejects external actionUrl for CTA', () => {
    const tpl = defaultEmailTemplates['billing.receipt_submitted'];
    expect(tpl).toBeTruthy();
    if (!tpl) return;
    const built = buildNotificationEmail({
      template: tpl,
      vars: {
        brandName: 'دایرکتورا',
        workspaceName: 'w',
        amountToman: '1',
        referenceCode: 'r',
        actionUrl: 'https://evil.example/phish',
      },
      appUrl: 'https://app.example',
      variant: 'user',
    });
    expect(built.bodyHtml).not.toContain('evil.example');
  });

  it('escapes html vars and leaves no mustaches for all events', () => {
    for (const def of notificationEvents) {
      const tpl = defaultEmailTemplates[def.key];
      if (!tpl) {
        expect(tpl).toBeTruthy();
        continue;
      }
      const vars: Record<string, string> = {
        brandName: 'دایرکتورا',
        displayName: 'کاربر',
        actionUrl: 'https://app.example/app',
        workspaceName: 'w',
        amountToman: '100',
        referenceCode: 'R',
        planName: 'رشد',
        endsAtFa: '۱۴۰۴/۰۱/۰۱',
        daysLeft: '3',
        accountName: 'shop',
        dateFa: '۱۴۰۴/۰۱/۰۱',
        timeFa: '۱۲:۰۰',
        ip: '1.2.3.4',
        providerLabel: 'SMS.ir',
        balance: '1200',
        subject: 'موضوع',
        name: '<script>alert(1)</script>',
        contact: 'c',
        preview: '<b>x</b>',
        percent: '80',
        used: '۸۰',
        max: '۱۰۰',
        roleLabel: 'مدیر',
        last4: '1234',
        reviewNote: '<script>x</script>',
      };
      const built = buildNotificationEmail({
        template: tpl,
        vars,
        appUrl: 'https://app.example',
        variant: def.variant,
      });
      expect(built.subject).not.toContain('{{');
      expect(built.bodyHtml).not.toContain('{{');
      expect(built.bodyHtml).not.toContain('<script>');
      expect(built.subject.length).toBeLessThan(120);
    }
  });

  it('contact preview escapes in html', () => {
    const tpl = defaultEmailTemplates['contact.form_submitted'];
    expect(tpl).toBeTruthy();
    if (!tpl) return;
    const built = buildNotificationEmail({
      template: tpl,
      vars: { ...sampleVars.contact, brandName: 'دایرکتورا' },
      appUrl: 'https://app.example',
      variant: 'admin',
    });
    expect(built.bodyHtml).toContain('&lt;script&gt;');
  });
});