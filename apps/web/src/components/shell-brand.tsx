import Image from 'next/image';
import Link from 'next/link';

export function ShellBrand({ href, compact = false }: { href: string; compact?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <Image
        src="/brand/directora-logo.png"
        alt="دایرکتورا"
        width={compact ? 32 : 36}
        height={compact ? 32 : 36}
        className="rounded-md"
        style={{ width: compact ? 32 : 36, height: 'auto' }}
        priority
      />
      {compact ? null : (
        <span
          data-brand-label
          className="truncate text-sm font-semibold text-foreground group-data-[collapsed=true]/sidebar:hidden"
        >
          دایرکتورا
        </span>
      )}
    </Link>
  );
}