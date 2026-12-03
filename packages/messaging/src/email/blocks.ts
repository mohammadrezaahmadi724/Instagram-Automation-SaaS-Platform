const INK = '#021739';
const MUTED = '#5f6c87';

const CALLOUT: Record<'info' | 'success' | 'warning' | 'danger', { bg: string; border: string }> =
  {
    info: { bg: '#eef5ff', border: '#056FDF' },
    success: { bg: '#ecfdf5', border: '#059669' },
    warning: { bg: '#fffbeb', border: '#d97706' },
    danger: { bg: '#fef2f2', border: '#dc2626' },
  };

function cellStyle(extra = '') {
  return `font-family:Tahoma,'Segoe UI',Arial,sans-serif;color:${INK};font-size:15px;line-height:1.8;text-align:right;direction:rtl;${extra}`;
}

export function heading(text: string) {
  return `<p style="${cellStyle('font-size:18px;font-weight:bold;margin:0 0 12px 0')}">${text}</p>`;
}

export function paragraph(html: string) {
  return `<p style="${cellStyle('margin:0 0 14px 0')}">${html}</p>`;
}

export function infoRows(rows: [string, string][]) {
  const trs = rows
    .map(
      ([label, value]) =>
        `<tr><td style="${cellStyle('padding:6px 0;color:' + MUTED + ';width:38%;vertical-align:top')}">${label}</td>` +
        `<td style="${cellStyle('padding:6px 0;font-weight:600;vertical-align:top')}" dir="rtl" align="right">${value}</td></tr>`,
    )
    .join('');
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" dir="rtl" style="margin:8px 0 16px 0">${trs}</table>`;
}

export function callout(tone: 'info' | 'success' | 'warning' | 'danger', html: string) {
  const { bg, border } = CALLOUT[tone];
  return (
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" dir="rtl" style="margin:0 0 16px 0">` +
    `<tr><td style="background:${bg};border-right:4px solid ${border};padding:12px 14px;${cellStyle()}" align="right">${html}</td></tr></table>`
  );
}

export function mutedNote(html: string) {
  return `<p style="${cellStyle('color:' + MUTED + ';font-size:13px;margin:16px 0 0 0')}">${html}</p>`;
}