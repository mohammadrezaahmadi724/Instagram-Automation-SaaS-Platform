import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { loadSession } from '../../src/auth/service';
import { MarketingShell } from '../../src/marketing/shell';
import { loadMarketingSiteHeader } from '../../src/marketing/marketing-page-shell';
import { loadPublicSupportPage } from '../../src/support/service';
import { SupportContributionForm } from './support-form';

export const metadata: Metadata = {
  title: 'حمایت از دایرکتورا',
  description: 'حمایت مالی داوطلبانه با کارت‌به‌کارت — بدون درگاه آنلاین.',
};

export default async function SupportUsPage() {
  const page = await loadPublicSupportPage();
  if (!page?.enabled) notFound();
  const token = (await cookies()).get('directora_session')?.value ?? '';
  const session = token ? await loadSession(token) : null;
  const { settings } = page;
  const siteHeader = await loadMarketingSiteHeader();

  return (
    <MarketingShell loggedIn={Boolean(session)} siteHeader={siteHeader}>
      <article className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-10">
        <h1 className="text-3xl font-bold">{settings.pageTitle}</h1>
        <p className="text-subtle">{settings.pageIntro}</p>
        <SupportContributionForm
          cardNumber={settings.cardNumber}
          accountHolderName={settings.accountHolderName}
          suggestedAmountsRial={settings.suggestedAmountsRial}
          customAmountEnabled={settings.customAmountEnabled}
          minAmountRial={settings.minAmountRial}
          maxAmountRial={settings.maxAmountRial}
        />
      </article>
    </MarketingShell>
  );
}