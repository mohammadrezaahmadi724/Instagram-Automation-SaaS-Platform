'use client';

import type { ReactNode } from 'react';

export function PhonePreview({
  pageUsername,
  inboundText,
  outboundTexts,
  children,
}: {
  pageUsername: string;
  inboundText: string;
  outboundTexts: string[];
  children?: ReactNode;
}) {
  return (
    <div
      className="mx-auto w-full max-w-[280px] rounded-[2rem] border-4 border-ink-900 bg-ink-900 p-2 shadow-lg"
      data-testid="auto-wizard-phone-preview"
    >
      <div className="overflow-hidden rounded-[1.5rem] bg-background">
        <div className="bg-surface-sunken px-3 py-2 text-center text-xs text-muted">اینستاگرام</div>
        <div className="flex flex-col gap-3 p-3 min-h-[320px]">
          <p className="text-center text-xs text-muted">
            <bdi dir="ltr">@{pageUsername || 'page'}</bdi>
          </p>
          {inboundText ? (
            <Bubble align="start" className="bg-surface-sunken text-foreground">
              {inboundText}
            </Bubble>
          ) : (
            <p className="text-center text-xs text-muted">پیام نمونهٔ کاربر اینجا می‌آید</p>
          )}
          {outboundTexts.map((text, index) => (
            <Bubble key={`${index}-${text.slice(0, 8)}`} align="end" className="bg-primary text-primary-foreground">
              {text || '…'}
            </Bubble>
          ))}
          {children}
        </div>
      </div>
    </div>
  );
}

function Bubble({
  align,
  className,
  children,
}: {
  align: 'start' | 'end';
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
        align === 'start' ? 'self-start rounded-es-sm' : 'self-end rounded-ee-sm'
      } ${className ?? ''}`}
    >
      {children}
    </div>
  );
}