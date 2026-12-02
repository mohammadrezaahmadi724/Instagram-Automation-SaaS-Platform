import { toPersianDigits } from '@directora/core';
import { Avatar, Badge, Icon } from '@directora/ui';
import Link from 'next/link';

const statusMeta: Record<
  string,
  { label: string; variant: 'success' | 'warning' | 'danger' | 'info'; icon: 'check' | 'pending' }
> = {
  ACTIVE: { label: 'فعال', variant: 'success', icon: 'check' },
  EXPIRED: { label: 'منقضی', variant: 'warning', icon: 'pending' },
  REVOKED: { label: 'قطع‌شده', variant: 'danger', icon: 'pending' },
  ERROR: { label: 'خطا', variant: 'danger', icon: 'pending' },
};

export function InstagramAccountCard({
  account,
}: {
  account: {
    username: string;
    name: string | null;
    followersCount: number | null;
    status: string;
    profilePictureUrl: string | null;
    tokenExpiresAt: Date | null;
  };
}) {
  const meta = statusMeta[account.status] ?? {
    label: account.status,
    variant: 'warning' as const,
    icon: 'pending' as const,
  };
  return (
    <article className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm md:flex-row md:items-center md:justify-between">
      <h2 className="sr-only">حساب اینستاگرام</h2>
      <div className="flex items-center gap-3">
        <Avatar
          name={account.name || account.username}
          {...(account.profilePictureUrl ? { src: account.profilePictureUrl } : {})}
          size="lg"
        />
        <div>
          <p className="font-semibold">
            <bdi dir="ltr">@{account.username}</bdi>
          </p>
          {account.name ? <p className="text-sm text-subtle">{account.name}</p> : null}
          <p className="text-sm text-subtle tabular-nums">
            <bdi dir="ltr">{toPersianDigits(String(account.followersCount ?? 0))}</bdi> دنبال‌کننده
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={meta.variant} className="gap-1">
          <Icon name={meta.icon} size={16} />
          {meta.label}
        </Badge>
        <span className="text-sm text-muted">
          انقضای توکن:{' '}
          {account.tokenExpiresAt
            ? account.tokenExpiresAt.toLocaleDateString('fa-IR')
            : 'نامشخص'}
        </span>
        {account.status !== 'ACTIVE' ? (
          <Link
            href="/api/instagram/oauth/start"
            className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm font-medium"
          >
            اتصال دوباره
          </Link>
        ) : null}
      </div>
    </article>
  );
}