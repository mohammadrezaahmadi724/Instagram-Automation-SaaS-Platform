const BRAND_BLUE = '#056FDF';
const CYAN = '#09C7FF';
const INK = '#021739';

export type EmailLayoutCta = { href: string; label: string };

export type RenderEmailLayoutInput = {
  appUrl: string;
  variant: 'user' | 'admin';
  preheaderHtml?: string;
  bodyHtml: string;
  cta?: EmailLayoutCta;
  footerNoteHtml?: string;
};

function bulletproofButton(cta: EmailLayoutCta) {
  return (
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="rtl" style="margin:20px 0 8px 0">` +
    `<tr><td align="right">` +
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>` +
    `<td align="center" bgcolor="${BRAND_BLUE}" style="border-radius:8px;background:${BRAND_BLUE}">` +
    `<a href="${cta.href}" style="display:inline-block;padding:14px 28px;font-family:Tahoma,'Segoe UI',Arial,sans-serif;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:8px">${cta.label}</a>` +
    `</td></tr></table></td></tr></table>`
  );
}

export function renderEmailLayout(input: RenderEmailLayoutInput): string {
  const logoUrl = `${input.appUrl.replace(/\/$/, '')}/brand/directora-logo.png`;
  const preheader = input.preheaderHtml?.trim()
    ? `<span style="display:none;max-height:0;overflow:hidden;mso-hide:all">${input.preheaderHtml}</span>`
    : '';
  const adminBadge =
    input.variant === 'admin'
      ? `<p style="margin:8px 0 0 0;font-family:Tahoma,'Segoe UI',Arial,sans-serif;font-size:13px;color:#5f6c87;text-align:center">اعلان مدیریتی دایرکتورا — ویژهٔ مدیران پلتفرم</p>`
      : '';
  const ctaBlock = input.cta ? bulletproofButton(input.cta) : '';
  const footerExtra = input.footerNoteHtml
    ? `<p style="margin:8px 0 0 0;font-family:Tahoma,'Segoe UI',Arial,sans-serif;font-size:13px;color:#5f6c87;line-height:1.7;text-align:center">${input.footerNoteHtml}</p>`
    : '';

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>دایرکتورا</title>
</head>
<body style="margin:0;padding:0;background:#f5f7fb">
${preheader}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f5f7fb">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr>
<td width="50%" height="6" style="background:${BRAND_BLUE};font-size:0;line-height:0">&nbsp;</td>
<td width="50%" height="6" style="background:${CYAN};font-size:0;line-height:0">&nbsp;</td>
</tr>
<tr><td colspan="2" style="padding:24px 28px 8px 28px" align="center">
<img src="${logoUrl}" width="160" height="90" alt="دایرکتورا" style="display:block;border:0;margin:0 auto">
${adminBadge}
</td></tr>
<tr><td colspan="2" style="padding:8px 28px 24px 28px;color:${INK};font-family:Tahoma,'Segoe UI',Arial,sans-serif" align="right" dir="rtl">
${input.bodyHtml}
${ctaBlock}
</td></tr>
<tr><td colspan="2" style="padding:0 28px 28px 28px;border-top:1px solid #dce3ee" align="center" dir="rtl">
<p style="margin:16px 0 4px 0;font-family:Tahoma,'Segoe UI',Arial,sans-serif;font-size:14px;font-weight:bold;color:${INK}">دایرکتورا</p>
<p style="margin:0;font-family:Tahoma,'Segoe UI',Arial,sans-serif;font-size:13px;color:#5f6c87;line-height:1.7">
<a href="https://directora.ir" style="color:${BRAND_BLUE};text-decoration:none">directora.ir</a>
&nbsp;·&nbsp;
<a href="mailto:info@directora.ir" style="color:${BRAND_BLUE};text-decoration:none">info@directora.ir</a>
</p>
<p style="margin:12px 0 0 0;font-family:Tahoma,'Segoe UI',Arial,sans-serif;font-size:12px;color:#8f9bb3;line-height:1.6;text-align:center">این ایمیل خدماتی است و به‌دلیل فعالیت در حساب شما ارسال شده است.</p>
${footerExtra}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}