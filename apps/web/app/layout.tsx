import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { AppThemeProvider, Toaster } from '@directora/ui';
import { OrganizationWebSiteJsonLd } from '../src/seo/json-ld';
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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatnFont} suppressHydrationWarning>
      <body className={vazirmatnFont}>
        <OrganizationWebSiteJsonLd />
        <AppThemeProvider>
          {children}
          <Toaster />
        </AppThemeProvider>
      </body>
    </html>
  );
}
