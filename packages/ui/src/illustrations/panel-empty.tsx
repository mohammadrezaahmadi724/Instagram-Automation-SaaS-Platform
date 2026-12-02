import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

function SvgWrap({ children, title }: { children: ReactNode; title: string }) {
  return (
    <svg
      viewBox="0 0 120 80"
      width={120}
      height={80}
      role="img"
      aria-label={title}
      className="text-primary"
    >
      {children}
    </svg>
  );
}

export function IllustrationAutomations({ className }: { className?: string }) {
  return (
    <div className={cn('text-primary', className)}>
      <SvgWrap title="نمودار دستورها">
        <rect x="8" y="48" width="16" height="24" rx="4" className="fill-cyan-200" />
        <rect x="32" y="32" width="16" height="40" rx="4" className="fill-primary/30" />
        <rect x="56" y="20" width="16" height="52" rx="4" className="fill-primary/50" />
        <circle cx="92" cy="24" r="8" className="fill-orange-200 stroke-orange-400" strokeWidth="2" />
        <path d="M4 76h112" className="stroke-border" strokeWidth="2" />
      </SvgWrap>
    </div>
  );
}

export function IllustrationLogs({ className }: { className?: string }) {
  return (
    <div className={cn('text-primary', className)}>
      <SvgWrap title="گزارش ارسال">
        <rect x="12" y="16" width="96" height="48" rx="8" className="fill-surface stroke-border" strokeWidth="2" />
        <path d="M24 32h72M24 44h48M24 56h56" className="stroke-cyan-500" strokeWidth="2" />
      </SvgWrap>
    </div>
  );
}

export function IllustrationInstagram({ className }: { className?: string }) {
  return (
    <div className={cn('text-primary', className)}>
      <SvgWrap title="اتصال اینستاگرام">
        <rect x="28" y="12" width="64" height="56" rx="16" className="fill-primary/15 stroke-primary" strokeWidth="2" />
        <circle cx="60" cy="40" r="14" className="stroke-cyan-500" strokeWidth="2" fill="none" />
        <circle cx="84" cy="24" r="4" className="fill-orange-300" />
      </SvgWrap>
    </div>
  );
}

export function IllustrationInbox({ className }: { className?: string }) {
  return (
    <div className={cn('text-primary', className)}>
      <SvgWrap title="شروع کار">
        <path
          d="M12 24h96v40H12z"
          className="fill-cyan-100 stroke-cyan-600"
          strokeWidth="2"
          rx="8"
        />
        <path d="M12 24l48 28 48-28" className="stroke-primary" strokeWidth="2" fill="none" />
      </SvgWrap>
    </div>
  );
}