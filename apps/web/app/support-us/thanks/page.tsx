import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { loadSession } from '../../../src/auth/service';
import { MarketingShell } from '../../../src/marketing/shell';

export const metadata: Metadata = {
  title: 'متشکریم | حمایت از دایرکتورا',
};

export default async function SupportThanksPage() {
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  return (
    <MarketingShell loggedIn={Boolean(session)}>
      <article className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-16 text-center">
        <h1 className="text-3xl font-bold">متشکریم</h1>
        <p className="text-subtle">
          رسید شما ثبت شد و پس از بررسی توسط تیم، تأیید یا رد می‌شود. درگاه آنلاین استفاده نشده و
          فقط کارت‌به‌کارت بررسی می‌شود.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link href="/" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4">
            بازگشت به صفحهٔ اصلی
          </Link>
          <Link
            href="/support-us"
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-on-primary"
          >
            ثبت حمایت دیگر
          </Link>
        </div>
      </article>
    </MarketingShell>
  );
}