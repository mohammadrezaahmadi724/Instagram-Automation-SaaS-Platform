import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { AppThemeProvider, Toaster } from '@directora/ui';
import { OrganizationWebSiteJsonLd } from '../src/seo/json-ld';
import { readCspNonce } from '../src/security/nonce';
import { siteMetadataBase } from '../src/seo/site-config';
import { vazirmatn } from './fonts/local-fonts';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: siteMetadataBase(),
  title: 'دایرکتورا',
  description: 'اتوماسیون رسمی و امن اینستاگرام برای کسب‌وکارهای ایرانی',
  openGraph: {
    title: 'دایرکتورا',
    description: 'اتوماسیون رسمی و امن اینستاگرام برای کسب‌وکارهای ایرانی',
    siteName: 'دایرکتورا',
    locale: 'fa_IR',
    type: 'website',
  },
};

const vazirmatnFont = `${vazirmatn.variable} ${vazirmatn.className}`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = await readCspNonce();
  return (
    <html
      lang="fa"
      dir="rtl"
      className={vazirmatnFont}
      suppressHydrationWarning
      {...(nonce ? { nonce } : {})}
    >
      <body className={vazirmatnFont}>
        <OrganizationWebSiteJsonLd {...(nonce ? { nonce } : {})} />
        <AppThemeProvider {...(nonce ? { nonce } : {})}>
          {children}
          <Toaster />
        </AppThemeProvider>
      </body>
    </html>
  );
}
