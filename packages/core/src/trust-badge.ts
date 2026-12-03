const TRUST_HOST = 'trustseal.enamad.ir';

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function pickAttr(attrs: string, name: string): string | null {
  const re = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const match = attrs.match(re);
  if (!match) return null;
  return decodeEntities((match[2] ?? match[3] ?? match[4] ?? '').trim());
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function isAllowedTrustUrl(raw: string | null): boolean {
  if (!raw?.trim()) return false;
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'https:' && url.hostname.toLowerCase() === TRUST_HOST;
  } catch {
    return false;
  }
}

function rejectIfDangerous(html: string): string | null {
  if (/<\s*(script|iframe|object|embed|svg|link|meta|style)\b/i.test(html)) {
    return 'فقط تگ‌های a و img مجاز هستند';
  }
  if (/\son\w+\s*=|javascript:/i.test(html)) {
    return 'ویژگی‌های خطرناک یا اسکریپت مجاز نیست';
  }
  if ((html.match(/<\s*a\b/gi)?.length ?? 0) > 1) return 'فقط یک لینک نماد اعتماد مجاز است';
  if ((html.match(/<\s*img\b/gi)?.length ?? 0) > 1) return 'فقط یک تصویر نماد مجاز است';
  return null;
}

export type TrustBadgeSlots = {
  enamadHtml?: string;
  samandehiHtml?: string;
};

export function sanitizeTrustBadgeHtml(input: string): { ok: true; html: string } | { ok: false; error: string } {
  const trimmed = input.trim();
  if (!trimmed) return { ok: true, html: '' };

  const danger = rejectIfDangerous(trimmed);
  if (danger) return { ok: false, error: danger };

  const anchorMatch = trimmed.match(/<\s*a\b([^>]*)>([\s\S]*?)<\s*\/\s*a\s*>/i);
  if (!anchorMatch) return { ok: false, error: 'ساختار نماد باید لینک (a) دور تصویر (img) باشد' };

  const inner = anchorMatch[2] ?? '';
  const imgMatch = inner.match(/<\s*img\b([^>]*)\/?>/i);
  if (!imgMatch) return { ok: false, error: 'تصویر نماد (img) پیدا نشد' };

  const aAttrs = anchorMatch[1] ?? '';
  const imgAttrs = imgMatch[1] ?? '';

  const href = pickAttr(aAttrs, 'href');
  const src = pickAttr(imgAttrs, 'src');
  if (!isAllowedTrustUrl(href) || !isAllowedTrustUrl(src)) {
    return { ok: false, error: 'آدرس فقط از دامنهٔ trustseal.enamad.ir و با https مجاز است' };
  }

  const aReferrer = (pickAttr(aAttrs, 'referrerpolicy') ?? 'origin').toLowerCase();
  const imgReferrer = (pickAttr(imgAttrs, 'referrerpolicy') ?? 'origin').toLowerCase();
  if (aReferrer !== 'origin' || imgReferrer !== 'origin') {
    return { ok: false, error: 'referrerpolicy باید origin باشد' };
  }

  const target = pickAttr(aAttrs, 'target') ?? '_blank';
  if (target !== '_blank') return { ok: false, error: 'target باید _blank باشد' };

  const code = pickAttr(imgAttrs, 'code') ?? pickAttr(aAttrs, 'code');
  if (!code) return { ok: false, error: 'کد نماد (code) لازم است' };

  const aId = pickAttr(aAttrs, 'id');
  const imgId = pickAttr(imgAttrs, 'id');
  const aCode = pickAttr(aAttrs, 'Code');

  const html =
    `<a referrerpolicy="origin" target="_blank"` +
    (aId ? ` id="${escapeAttr(aId)}"` : '') +
    (aCode ? ` Code="${escapeAttr(aCode)}"` : '') +
    ` href="${escapeAttr(href!)}">` +
    `<img referrerpolicy="origin" src="${escapeAttr(src!)}" alt="نماد اعتماد الکترونیکی" code="${escapeAttr(code)}"` +
    (imgId ? ` id="${escapeAttr(imgId)}"` : '') +
    `></a>`;

  return { ok: true, html };
}

export const DEFAULT_ENAMAD_BADGE_HTML = `<a referrerpolicy="origin" target="_blank" href="https://trustseal.enamad.ir/?id=9046990&Code=qp3Sh24sOmdkuqZ6fymi0FBKFx3IwNVI"><img referrerpolicy="origin" src="https://trustseal.enamad.ir/logo.aspx?id=9046990&Code=qp3Sh24sOmdkuqZ6fymi0FBKFx3IwNVI" alt="نماد اعتماد الکترونیکی" code="qp3Sh24sOmdkuqZ6fymi0FBKFx3IwNVI"></a>`;

export function parseTrustBadgesSetting(input: unknown): TrustBadgeSlots {
  const record = input && typeof input === 'object' && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
  const enamadRaw = typeof record.enamadHtml === 'string' ? record.enamadHtml : '';
  const samandehiRaw = typeof record.samandehiHtml === 'string' ? record.samandehiHtml : '';
  const enamad = enamadRaw.trim() ? sanitizeTrustBadgeHtml(enamadRaw) : { ok: true as const, html: '' };
  const samandehi = samandehiRaw.trim() ? sanitizeTrustBadgeHtml(samandehiRaw) : { ok: true as const, html: '' };
  return {
    enamadHtml: enamad.ok ? enamad.html : '',
    samandehiHtml: samandehi.ok ? samandehi.html : '',
  };
}