import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { loadSession } from '../../src/auth/service';
import { MarketingShell } from '../../src/marketing/shell';

export const metadata: Metadata = {
  title: 'حذف داده | دایرکتورا',
  description: 'چگونه دادهٔ اینستاگرام و حساب دایرکتورا حذف می‌شود.',
};

export default async function DataDeletionPage() {
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  return (
    <MarketingShell loggedIn={Boolean(session)}>
      <article className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-10">
        <h1 className="text-3xl font-bold">حذف داده‌ها</h1>
        <p>
          از پنل، اتصال پیج را قطع کنید: توکن رمزشده حذف می‌شود، وضعیت حساب REVOKED می‌شود، دستورهای
          ACTIVE همان پیج PAUSED می‌شوند و webhookSubscribed روی false قرار می‌گیرد. unsubscribe
          رسمی متا از سمت ما صدا زده نمی‌شود؛ رویدادهایی که متا بعداً بفرستد ممکن است هنوز در
          webhook_events ذخیره شوند ولی اجرا نمی‌شوند (وضعیت IGNORED).
        </p>
        <p>
          متا می‌تواند callbackهای deauthorize یا حذف داده را صدا بزند. در آن مسیر علاوه بر حذف توکن و
          توقف دستورها، محتوای payloadJson رویدادهای وب‌هوک همان حساب پاک می‌شود و فیلدهای حساس
          لاگ اتوماسیون (مثل igsid و کلمهٔ کلیدی) خالی می‌شوند. یک رکورد حداقلی درخواست حذف با کد
          تأیید و igUserId، بدون توکن، ممکن است بماند.
        </p>
        <p>
          قطع اتصال از پنل به‌تنهایی پروفایل ذخیره‌شدهٔ پیج (نام کاربری، نام و …) و مخاطبین فضای کاری
          را حذف نمی‌کند.
        </p>
      </article>
    </MarketingShell>
  );
}
