import { getPrisma } from '@directora/db';
import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { loadSession } from '../src/auth/service';
import { HOME_FAQ_DEFAULTS } from '../src/marketing/home-defaults';
import { HomeJsonLd } from '../src/marketing/home-json-ld';
import { HomeLanding } from '../src/marketing/home-landing';
import { loadHomeSections, readHomeCms } from '../src/marketing/home-service';
import { MarketingShell } from '../src/marketing/shell';

const appUrl = (process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? 'http://127.0.0.1:3000').replace(
  /\/$/,
  '',
);

export const metadata: Metadata = {
  title: 'دایرکتورا | اتوماسیون اینستاگرام با API رسمی متا',
  description:
    'پاسخ خودکار کامنت، دایرکت و استوری برای پیج‌های حرفه‌ای — بدون رمز عبور، با اتصال رسمی و گزارش پنل.',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'دایرکتورا',
    description: 'اتوماسیون اینستاگرام برای کسب‌وکارهای ایرانی',
    url: appUrl,
    locale: 'fa_IR',
    type: 'website',
  },
};

export default async function HomePage() {
  await connection();
  const token = (await cookies()).get('directora_session')?.value ?? '';
  let session: Awaited<ReturnType<typeof loadSession>> = null;
  if (token) {
    try {
      session = await loadSession(token);
    } catch (error) {
      console.error('home: loadSession failed', error instanceof Error ? error.message : error);
    }
  }
  const url = process.env.DATABASE_URL;
  const sections = await loadHomeSections(url);
  const homeCms = await readHomeCms(url);
  let plans: Awaited<ReturnType<ReturnType<typeof getPrisma>['plan']['findMany']>> = [];
  let dbUnavailable = false;
  if (url) {
    try {
      plans = await getPrisma(url).plan.findMany({
        where: { isActive: true },
        orderBy: { priceRial: 'asc' },
      });
    } catch (error) {
      console.error('home: plans query failed', error instanceof Error ? error.message : error);
      dbUnavailable = true;
    }
  } else {
    dbUnavailable = true;
  }

  return (
    <>
      <HomeJsonLd faq={HOME_FAQ_DEFAULTS} appUrl={appUrl} />
      <MarketingShell loggedIn={Boolean(session)} homeCms={homeCms}>
        <HomeLanding
          sections={sections}
          faq={HOME_FAQ_DEFAULTS}
          plans={plans}
          dbUnavailable={dbUnavailable}
          cms={homeCms}
        />
      </MarketingShell>
    </>
  );
}