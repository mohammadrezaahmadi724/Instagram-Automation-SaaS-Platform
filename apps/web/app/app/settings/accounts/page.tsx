import { Icon } from '@directora/ui';
import Link from 'next/link';
import { listAccounts } from '../../../../src/instagram/queries';
import { requireProfile } from '../../../../src/panel/queries';
import { InstagramAccountCard } from '../../instagram-account-card';

export default async function SettingsAccountsPage() {
  const profile = await requireProfile();
  const accounts = await listAccounts(profile.workspace.id);
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">حساب‌های متصل</h1>
        <Link
          href="/app/instagram"
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border px-3 text-sm hover:bg-surface-sunken"
        >
          <Icon name="instagram" size={18} />
          مدیریت اتصال
        </Link>
      </div>
      {accounts.length === 0 ? (
        <p className="text-sm text-muted">
          هنوز پیجی وصل نشده.{' '}
          <Link href="/app/instagram" className="text-link">
            اتصال اینستاگرام
          </Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {accounts.map((account) => (
            <li key={account.id}>
              <InstagramAccountCard account={account} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}