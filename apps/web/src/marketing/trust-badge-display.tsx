'use client';

import { useMemo, useState } from 'react';

function parseBadgeHtml(html: string): { href: string; src: string } | null {
  const href = html.match(/\bhref="([^"]+)"/)?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const src = html.match(/\bsrc="([^"]+)"/)?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  if (!href || !src) return null;
  return { href, src };
}

export function TrustBadgeDisplay({ html }: { html: string }) {
  const parsed = useMemo(() => parseBadgeHtml(html), [html]);
  const [failed, setFailed] = useState(false);
  if (!parsed) return null;
  if (failed) {
    return (
      <a
        href={parsed.href}
        target="_blank"
        rel="noopener noreferrer"
        referrerPolicy="origin"
        className="inline-flex max-w-[10rem] items-center justify-center rounded border border-border bg-surface px-2 py-3 text-center text-xs text-muted"
      >
        نماد اعتماد الکترونیکی
      </a>
    );
  }
  return (
    <a href={parsed.href} target="_blank" rel="noopener noreferrer" referrerPolicy="origin" className="inline-block">
      {/* eslint-disable-next-line @next/next/no-img-element -- enamad external */}
      <img
        src={parsed.src}
        alt="نماد اعتماد الکترونیکی"
        referrerPolicy="origin"
        loading="lazy"
        decoding="async"
        className="max-h-24 w-auto"
        onError={() => setFailed(true)}
      />
    </a>
  );
}