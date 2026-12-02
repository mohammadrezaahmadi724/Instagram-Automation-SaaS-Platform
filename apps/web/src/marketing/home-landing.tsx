import { formatRialAsToman, toPersianDigits, type HomeSectionView } from '@directora/core';
import type { ReactNode } from 'react';
import { Badge, Card, CardContent } from '@directora/ui';
import Link from 'next/link';
import type { HOME_FAQ_DEFAULTS } from './home-defaults';
import { ServiceUnavailable } from './service-unavailable';

type PlanRow = {
  id: string;
  nameFa: string;
  code: string;
  priceRial: bigint;
  durationDays: number;
  maxInstagramAccounts: number;
  maxFollowers: number | null;
  minFollowers: number;
};

function variantShell(section: HomeSectionView, children: ReactNode) {
  const base = 'relative mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-12 md:py-16';
  if (section.variant === 'dark') {
    return (
      <section id={section.id} className={`${base} bg-[#021739] text-white`}>
        <div className="pointer-events-none absolute left-8 top-8 h-24 w-24 rounded-full bg-[#FF8A3D]/15 blur-2xl" aria-hidden />
        {children}
      </section>
    );
  }
  if (section.variant === 'brand') {
    return (
      <section id={section.id} className={`${base} bg-[#056FDF] text-white`}>
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-bl from-[#021739]/40 to-transparent"
          aria-hidden
        />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-[#FF8A3D]/20 blur-3xl" aria-hidden />
        {children}
      </section>
    );
  }
  if (section.variant === 'accent') {
    return (
      <section id={section.id} className={`${base} bg-surface-sunken/80`}>
        <div className="pointer-events-none absolute right-4 top-4 h-20 w-20 rounded-full bg-[#FF8A3D]/25 blur-2xl" aria-hidden />
        {children}
      </section>
    );
  }
  return (
    <section id={section.id} className={`${base} border-b border-border/50`}>
      {children}
    </section>
  );
}

function SectionHeader({ section }: { section: HomeSectionView }) {
  const onBrand = section.variant === 'brand' || section.variant === 'dark';
  return (
    <header className="flex max-w-3xl flex-col gap-3">
      <h2 className={`text-3xl font-extrabold tracking-tight md:text-4xl ${onBrand ? 'text-white' : ''}`}>
        {section.title}
      </h2>
      {section.subtitle ? (
        <p className={`text-lg ${onBrand ? 'text-white/90' : 'text-subtle'}`}>{section.subtitle}</p>
      ) : null}
      {section.body ? (
        <p className={`text-base leading-8 ${onBrand ? 'text-white/85' : 'text-muted'}`}>{section.body}</p>
      ) : null}
    </header>
  );
}

function tier(code: string, maxFollowers: number | null, minFollowers: number) {
  if (code === 'FREE_TRIAL') return 'آزمایشی ۷ روزه';
  if (code === 'AGENCY') return 'آژانس';
  if (maxFollowers !== null && maxFollowers < 25000) return 'زیر ۲۵ هزار فالوور';
  if (minFollowers >= 25000) return 'بالای ۲۵ هزار فالوور';
  return 'پلن فعال';
}

export function HomeLanding({
  sections,
  faq,
  plans,
  dbUnavailable,
}: {
  sections: HomeSectionView[];
  faq: typeof HOME_FAQ_DEFAULTS;
  plans: PlanRow[];
  dbUnavailable: boolean;
}) {
  const hero = sections.find((s) => s.id === 'hero');

  return (
    <>
      {hero ? (
        <section id="hero" className="relative scroll-mt-24 overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#056FDF]/20 via-background to-background" />
          <div className="pointer-events-none absolute -left-20 top-20 h-64 w-64 rounded-full bg-[#09C7FF]/25 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -right-10 bottom-0 h-48 w-48 rounded-full bg-[#FF8A3D]/20 blur-3xl" aria-hidden />
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
            <div className="flex flex-col gap-5">
              <Badge className="w-fit border-[#056FDF]/40 bg-surface text-foreground">Instagram Platform API</Badge>
              <h1 className="text-4xl font-extrabold leading-tight text-foreground md:text-5xl">{hero.title}</h1>
              <p className="text-xl text-subtle">{hero.subtitle}</p>
              <div className="flex flex-wrap gap-3">
                {hero.ctaLabel && hero.ctaHref ? (
                  <Link
                    href={hero.ctaHref}
                    className="inline-flex min-h-12 items-center rounded-xl bg-[#056FDF] px-6 text-lg font-semibold text-white shadow-lg shadow-[#056FDF]/30 hover:bg-[#0456c4]"
                  >
                    {hero.ctaLabel}
                  </Link>
                ) : null}
                <a
                  href="#pricing"
                  className="inline-flex min-h-12 items-center rounded-xl border-2 border-[#056FDF]/40 bg-surface px-6 font-semibold hover:bg-surface-sunken"
                >
                  تعرفه‌ها
                </a>
              </div>
            </div>
            <Card className="border-[#09C7FF]/30 bg-surface/95 shadow-xl ring-2 ring-[#056FDF]/20">
              <CardContent className="flex flex-col gap-3 p-6">
                <Badge variant="neutral">نمونهٔ شماتیک — دادهٔ زنده نیست</Badge>
                <p className="font-bold text-[#021739] dark:text-foreground">دستور: قیمت</p>
                <p className="rounded-lg bg-surface-sunken p-3 text-sm">کامنت: «قیمت محصول چقدر است؟»</p>
                <p className="rounded-lg border border-[#09C7FF]/40 bg-gradient-to-l from-[#09C7FF]/10 to-transparent p-3 text-sm">
                  دایرکت: «سلام! فهرست قیمت را برایتان فرستادم.»
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
      ) : null}

      <nav
        aria-label="بخش‌های صفحه"
        className="sticky top-[4.5rem] z-30 border-b border-border/60 bg-background/95 backdrop-blur-md"
      >
        <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 text-sm">
          {sections
            .filter((s) => s.navLabel && s.id !== 'hero')
            .map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="inline-flex whitespace-nowrap rounded-md px-3 py-2 hover:bg-surface-sunken"
                >
                  {s.navLabel}
                </a>
              </li>
            ))}
          <li>
            <a href="#pricing" className="inline-flex whitespace-nowrap rounded-md px-3 py-2 hover:bg-surface-sunken">
              تعرفه
            </a>
          </li>
          <li>
            <a href="#faq" className="inline-flex whitespace-nowrap rounded-md px-3 py-2 hover:bg-surface-sunken">
              سوالات
            </a>
          </li>
        </ul>
      </nav>

      {sections
        .filter((s) => s.id !== 'hero' && s.id !== 'pricing' && s.id !== 'faq')
        .map((section) => (
          <div key={section.id}>
            {variantShell(
              section,
              <div className="flex flex-col gap-6">
                <SectionHeader section={section} />
                {section.bullets.length > 0 ? (
                  <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {section.bullets.map((item) => (
                      <li
                        key={item}
                        className={`rounded-xl border p-4 text-sm shadow-sm ring-1 ring-[#056FDF]/10 ${
                          section.variant === 'brand' || section.variant === 'dark'
                            ? 'border-white/20 bg-white/10 text-white'
                            : 'border-border bg-surface'
                        }`}
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {section.ctaLabel && section.ctaHref ? (
                  <Link
                    href={section.ctaHref}
                    className={
                      section.variant === 'brand' || section.variant === 'dark'
                        ? 'font-semibold text-white underline decoration-white/60'
                        : 'text-link font-semibold'
                    }
                  >
                    {section.ctaLabel}
                  </Link>
                ) : null}
              </div>,
            )}
          </div>
        ))}

      {sections.some((s) => s.id === 'pricing') ? (
        <section id="pricing" className="scroll-mt-24 bg-gradient-to-b from-surface to-background py-14">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4">
            <h2 className="text-3xl font-extrabold text-[#021739] dark:text-foreground">تعرفه‌های فعال</h2>
            <p className="text-subtle">مبالغ مستقیماً از پلن‌های فعال پایگاه داده خوانده می‌شوند.</p>
            {dbUnavailable ? (
              <ServiceUnavailable />
            ) : plans.length === 0 ? (
              <p className="text-subtle">تعرفه‌ای ثبت نشده است.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {plans.map((plan) => (
                  <article
                    key={plan.id}
                    className="flex flex-col gap-3 rounded-2xl border-2 border-[#056FDF]/25 bg-surface p-6 shadow-lg"
                  >
                    <h3 className="text-xl font-bold">{plan.nameFa}</h3>
                    <Badge>{tier(plan.code, plan.maxFollowers, plan.minFollowers)}</Badge>
                    <p className="text-3xl font-extrabold tabular-nums text-[#056FDF] dark:text-[#09C7FF]">
                      {formatRialAsToman(plan.priceRial)}
                    </p>
                    <p className="text-sm text-muted">
                      {toPersianDigits(String(plan.maxInstagramAccounts))} حساب ·{' '}
                      {toPersianDigits(String(plan.durationDays))} روز
                    </p>
                    <Link href="/login" className="mt-auto font-semibold text-[#056FDF] dark:text-[#09C7FF]">
                      شروع با این پلن
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : null}

      {sections.some((s) => s.id === 'faq') ? (
        <section id="faq" className="mx-auto flex w-full max-w-6xl flex-col gap-4 scroll-mt-24 px-4 py-14">
          <h2 className="text-3xl font-extrabold">سوالات متداول</h2>
          {faq.map((item) => (
            <details key={item.question} className="rounded-xl border border-border bg-surface p-4 shadow-sm">
              <summary className="min-h-11 cursor-pointer font-semibold">{item.question}</summary>
              <p className="mt-2 text-sm leading-8 text-subtle">{item.answer}</p>
            </details>
          ))}
        </section>
      ) : null}
    </>
  );
}