import { EmptyState } from '@directora/ui';
import Link from 'next/link';

export function PhasePlaceholder({
  title,
  description,
  phase,
  primaryHref,
  primaryLabel,
}: {
  title: string;
  description: string;
  phase: string;
  primaryHref?: string;
  primaryLabel?: string;
}) {
  return (
    <EmptyState
      kind="first-use"
      title={title}
      description={`${description} (${phase})`}
      action={
        primaryHref && primaryLabel ? (
          <Link href={primaryHref} className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-foreground">
            {primaryLabel}
          </Link>
        ) : undefined
      }
    />
  );
}