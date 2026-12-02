import {
  formatRialAsToman,
  toPersianDigits,
  visibleHomeCmsLinks,
  visibleHomeCmsNews,
  type HomeCmsDocument,
  type HomeSectionView,
} from '@directora/core';
import { Badge, Card, CardContent, Icon } from '@directora/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { HOME_FAQ_DEFAULTS } from './home-defaults';
import { FEATURE_CARDS, PAIN_POINT_CARDS } from './home-defaults';
import { ServiceUnavailable } from './service-unavailable';
import { HomeFloatingActions } from './home-floating';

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

function sectionById(sections: HomeSectionView[], id: HomeSectionView['id']) {
  return sections.find((s) => s.id === id);
}

function SectionBlock({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={`scroll-mt-28 px-4 py-12 md:py-16 ${className ?? ''}`}>
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </section>
  );
}

function tier(code: string, maxFollowers: number | null, minFollowers: number) {
  if (code === 'FREE_TRIAL') return 'آزمایشی ۷ روزه';
  if (code === 'AGENCY') return 'آژانس';
  if (maxFollowers !== null && maxFollowers < 25000) return 'زیر ۲۵ هزار فالوور';
  if (minFollowers >= 25000) return 'بالای ۲۵ هزار فالوور';
  return 'پلن فعال';
}

function ProductMockup() {
  return (
    <Card className="relative overflow-hidden border-2 border-[#09C7FF]/40 bg-surface shadow-2xl ring-4 ring-[#056FDF]/15">
      <MockupBanner />
      <CardContent className="flex flex-col gap-4 p-6">
        <Badge className="w-fit border-[#056FDF]/30 bg-[#056FDF]/10 text-[#021739] dark:text-foreground">
          نمای شماتیک — دادهٔ زنده نیست
        </Badge>
        <div className="grid gap-3">
          <MockupLine label="کامنت مشتری" tone="muted" text="قیمت این مدل چقدره؟" />
          <MockupLine label="پاسخ خودکار" tone="brand" text="سلام! لیست قیمت را در پیام خصوصی فرستادم." />
        </div>
        <MockupStats />
      </CardContent>
    </Card>
  );
}

function MockupBanner() {
  return (
    <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-l from-[#056FDF] to-[#09C7FF] px-4 py-2 text-xs font-semibold text-white">
      <span className="inline-flex items-center gap-2">
        <Icon name="instagram" size={16} className="text-white" />
        پیج نمونه
      </span>
      <span className="rounded-full bg-white/20 px-2 py-0.5">فعال</span>
    </div>
  );
}

function MockupLine({ label, text, tone }: { label: string; text: string; tone: 'muted' | 'brand' }) {
  return (
    <Framed>
      <p className="text-xs font-medium text-subtle">{label}</p>
      <p
        className={
          tone === 'brand'
            ? 'rounded-xl border border-[#09C7FF]/50 bg-gradient-to-l from-[#09C7FF]/15 to-transparent p-3 text-sm'
            : 'rounded-xl bg-surface-sunken p-3 text-sm'
        }
      >
        {text}
      </p>
    </Framed>
  );
}

function MockupStats() {
  return (
    <div className="grid grid-cols-3 gap-2 text-center text-xs">
      {[
        { icon: 'send' as const, value: '۴۲', label: 'پاسخ امروز' },
        { icon: 'check' as const, value: '۹۸٪', label: 'موفق' },
        { icon: 'chart' as const, value: '۱۲', label: 'دستور فعال' },
      ].map((item) => (
        <MockupStatCell key={item.label} {...item} />
      ))}
    </div>
  );
}

function Framed({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-1">{children}</div>;
}

function MockupStatCell({ icon, value, label }: { icon: 'send' | 'check' | 'chart'; value: string; label: string }) {
  return (
    <div className="rounded-lg border border-border/60 bg-surface-sunken/80 p-2">
      <Icon name={icon} size={18} className="mx-auto text-[#056FDF] dark:text-[#09C7FF]" />
      <p className="mt-1 font-bold tabular-nums">{value}</p>
      <p className="text-muted">{label}</p>
    </div>
  );
}

function BrandCarousel({ cms }: { cms: HomeCmsDocument | null }) {
  const items = visibleHomeCmsLinks(cms?.brands);
  if (items.length === 0) return null;
  return (
    <SectionBlock id="brands" className="border-y border-border/50 bg-surface-sunken/40">
      <p className="mb-6 text-center text-sm font-semibold text-subtle">همکاری با برندها</p>
      <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="min-w-[140px] snap-center">
            <BrandTile item={item} />
          </li>
        ))}
      </ul>
    </SectionBlock>
  );
}

function BrandTile({ item }: { item: { label?: string; href?: string; imageUrl?: string } }) {
  const inner = (
    <span className="flex h-24 w-full items-center justify-center rounded-2xl border border-border bg-surface px-4 shadow-sm">
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- CMS URL دلخواه
        <img src={item.imageUrl} alt={item.label ?? 'برند'} className="max-h-12 w-auto object-contain" />
      ) : (
        <span className="text-sm font-semibold text-muted">{item.label}</span>
      )}
    </span>
  );
  if (item.href) {
    return (
      <a href={item.href} className="block transition hover:opacity-90">
        {inner}
      </a>
    );
  }
  return inner;
}

function PartnersRow({ cms }: { cms: HomeCmsDocument | null }) {
  const items = visibleHomeCmsLinks(cms?.partners);
  if (items.length === 0) return null;
  return (
    <SectionBlock id="partners" className="bg-background">
      <h2 className="mb-6 text-center text-2xl font-extrabold text-[#021739] dark:text-foreground">همراهان</h2>
      <div className="flex flex-wrap items-center justify-center gap-6">
        {items.map((item, index) => (
          <BrandTile key={`partner-${index}`} item={item} />
        ))}
      </div>
    </SectionBlock>
  );
}

function NewsStrip({ cms }: { cms: HomeCmsDocument | null }) {
  const items = visibleHomeCmsNews(cms?.news);
  if (items.length === 0) return null;
  return (
    <SectionBlock id="news" className="border-t border-border/50">
      <h2 className="mb-6 text-2xl font-extrabold">اخبار و به‌روزرسانی‌ها</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item, index) => (
          <article key={`${item.title}-${index}`} className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-5 shadow-sm">
            {item.date ? <p className="text-xs text-muted">{item.date}</p> : null}
            <h3 className="text-lg font-bold">{item.title}</h3>
            {item.excerpt ? <p className="text-sm leading-7 text-subtle">{item.excerpt}</p> : null}
            {item.href ? (
              <Link href={item.href} className="mt-auto text-sm font-semibold text-[#056FDF] dark:text-[#09C7FF]">
                ادامه
              </Link>
            ) : null}
          </article>
        ))}
      </div>
    </SectionBlock>
  );
}

export function HomeLanding({
  sections,
  faq,
  plans,
  dbUnavailable,
  cms,
}: {
  sections: HomeSectionView[];
  faq: typeof HOME_FAQ_DEFAULTS;
  plans: PlanRow[];
  dbUnavailable: boolean;
  cms: HomeCmsDocument | null;
}) {
  const hero = sectionById(sections, 'hero');
  const pain = sectionById(sections, 'pain_points');
  const how = sectionById(sections, 'how_it_works');
  const why = sectionById(sections, 'why_us');
  const features = sectionById(sections, 'features');
  const consult = sectionById(sections, 'consult_cta');
  const activation = sectionById(sections, 'activation_steps');
  const trial = sectionById(sections, 'trial_card');
  const pricing = sectionById(sections, 'pricing');
  const forWhom = sectionById(sections, 'for_whom');
  const iran = sectionById(sections, 'iran_business');
  const faqSection = sectionById(sections, 'faq');

  const navItems = sections.filter((s) => s.navLabel);

  return (
    <>
      <nav
        aria-label="بخش‌های صفحه"
        className="sticky top-[4.5rem] z-30 border-b border-border/60 bg-background/95 backdrop-blur-md"
      >
        <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-2 text-sm">
          {navItems.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="inline-flex whitespace-nowrap rounded-md px-3 py-2 hover:bg-surface-sunken">
                {s.navLabel}
              </a>
            </li>
          ))}
          {pricing ? (
            <li>
              <a href="#pricing" className="inline-flex whitespace-nowrap rounded-md px-3 py-2 hover:bg-surface-sunken">
                تعرفه
              </a>
            </li>
          ) : null}
          {faqSection ? (
            <li>
              <a href="#faq" className="inline-flex whitespace-nowrap rounded-md px-3 py-2 hover:bg-surface-sunken">
                سوالات
              </a>
            </li>
          ) : null}
        </ul>
      </nav>

      {hero ? (
        <section id="hero" className="relative scroll-mt-28 overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#056FDF]/25 via-background to-background" />
          <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#09C7FF]/20 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -right-16 bottom-0 h-56 w-56 rounded-full bg-[#FF8A3D]/15 blur-3xl" aria-hidden />
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 md:grid-cols-2 md:items-center md:py-20">
            <HeroCopy hero={hero} />
            <ProductMockup />
          </div>
        </section>
      ) : null}

      {pain ? (
        <SectionBlock id="pain_points">
          <h2 className="text-3xl font-extrabold text-[#021739] dark:text-foreground md:text-4xl">{pain.title}</h2>
          {pain.subtitle ? <p className="mt-3 text-lg text-subtle">{pain.subtitle}</p> : null}
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PAIN_POINT_CARDS.map((card) => (
              <li
                key={card.title}
                className="flex flex-col gap-2 rounded-2xl border-l-4 border-l-[#FF8A3D] bg-surface p-5 shadow-md ring-1 ring-[#056FDF]/10"
              >
                <Icon name="notifications" size={24} className="text-[#056FDF]" label={card.title} />
                <h3 className="font-bold">{card.title}</h3>
                <p className="text-sm leading-7 text-subtle">{card.body}</p>
              </li>
            ))}
          </ul>
        </SectionBlock>
      ) : null}

      <BrandCarousel cms={cms} />

      {how ? (
        <SectionBlock id="how_it_works" className="bg-surface-sunken/50">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-3xl font-extrabold md:text-4xl">{how.title}</h2>
              {how.subtitle ? <p className="mt-3 text-lg text-subtle">{how.subtitle}</p> : null}
              <ol className="mt-6 flex flex-col gap-4">
                {how.bullets.map((step, index) => (
                  <li key={step} className="flex gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#056FDF] text-lg font-bold text-white">
                      {toPersianDigits(String(index + 1))}
                    </span>
                    <span className="pt-2 font-medium">{step}</span>
                  </li>
                ))}
              </ol>
              {how.ctaLabel && how.ctaHref ? (
                <Link href={how.ctaHref} className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-[#056FDF] px-6 font-semibold text-white">
                  {how.ctaLabel}
                </Link>
              ) : null}
            </div>
            <VideoStylePanel mediaUrl={how.mediaUrl} alt={how.imageAlt ?? how.title} body={how.body} />
          </div>
        </SectionBlock>
      ) : null}

      {why ? (
        <SectionBlock id="why_us">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <IllustrationPanel />
            <WhyUsCopy why={why} />
          </div>
        </SectionBlock>
      ) : null}

      {features ? (
        <SectionBlock id="features" className="bg-[#056FDF] text-white">
          <h2 className="text-3xl font-extrabold md:text-4xl">{features.title}</h2>
          {features.subtitle ? <p className="mt-3 text-lg text-white">{features.subtitle}</p> : null}
          <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {FEATURE_CARDS.map((card) => (
              <li key={card.title} className="flex flex-col gap-3 rounded-2xl border border-white/30 bg-[#0456c4] p-5 shadow-md">
                <Icon name={card.icon} size={24} className="size-8 text-[#09C7FF]" label={card.title} />
                <h3 className="text-xl font-bold">{card.title}</h3>
                <ul className="flex flex-col gap-2 text-sm text-white">
                  {card.bullets.map((b) => (
                    <li key={b} className="flex gap-2">
                      <span className="text-white">•</span>
                      {b}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          {features.ctaLabel && features.ctaHref ? (
            <Link href={features.ctaHref} className="mt-8 inline-flex rounded-xl bg-white px-6 py-3 font-bold text-[#056FDF]">
              {features.ctaLabel}
            </Link>
          ) : null}
        </SectionBlock>
      ) : null}

      {consult ? (
        <section
          id="consult_cta"
          className="scroll-mt-28 bg-gradient-to-l from-[#021739] to-[#056FDF] px-4 py-14 text-white"
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <ConsultCopy consult={consult} />
            {consult.ctaLabel && consult.ctaHref ? (
              <Link
                href={consult.ctaHref}
                className="inline-flex min-h-12 shrink-0 items-center rounded-full bg-[#FF8A3D] px-8 text-lg font-bold text-[#021739] shadow-lg"
              >
                {consult.ctaLabel}
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      {activation ? (
        <SectionBlock id="activation_steps">
          <h2 className="text-3xl font-extrabold">{activation.title}</h2>
          {activation.subtitle ? <p className="mt-2 text-subtle">{activation.subtitle}</p> : null}
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {activation.bullets.map((step, index) => (
              <div key={step} className="relative rounded-2xl border-2 border-dashed border-[#09C7FF]/40 bg-surface p-5 pt-10 shadow-sm">
                <span className="absolute -top-4 right-4 rounded-lg bg-[#09C7FF] px-3 py-1 text-sm font-bold text-[#021739]">
                  گام {toPersianDigits(String(index + 1))}
                </span>
                <p className="font-semibold leading-8">{step}</p>
              </div>
            ))}
          </div>
        </SectionBlock>
      ) : null}

      {trial ? (
        <SectionBlock id="trial_card" className="bg-gradient-to-r from-[#09C7FF]/15 to-transparent">
          <div className="flex flex-col gap-6 rounded-3xl border-2 border-[#056FDF]/30 bg-surface p-8 shadow-xl md:flex-row md:items-center md:justify-between">
            <div>
              <Badge className="mb-3 border-[#056FDF]/40">بدون تعهد بلندمدت</Badge>
              <h2 className="text-3xl font-extrabold text-[#056FDF] dark:text-[#09C7FF]">{trial.title}</h2>
              {trial.subtitle ? <p className="mt-2 text-xl font-medium">{trial.subtitle}</p> : null}
              {trial.body ? <p className="mt-3 max-w-xl text-subtle">{trial.body}</p> : null}
              <ul className="mt-4 flex flex-wrap gap-3 text-sm">
                {trial.bullets.map((b) => (
                  <li key={b} className="rounded-full bg-surface-sunken px-3 py-1">
                    {b}
                  </li>
                ))}
              </ul>
            </div>
            {trial.ctaLabel && trial.ctaHref ? (
              <Link href={trial.ctaHref} className="inline-flex min-h-14 items-center rounded-2xl bg-[#056FDF] px-8 text-lg font-bold text-white shadow-lg">
                {trial.ctaLabel}
              </Link>
            ) : null}
          </div>
        </SectionBlock>
      ) : null}

      {pricing ? (
        <section id="pricing" className="scroll-mt-28 bg-gradient-to-b from-surface to-background py-14">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4">
            <h2 className="text-3xl font-extrabold text-[#021739] dark:text-foreground">{pricing.title}</h2>
            {pricing.subtitle ? <p className="text-subtle">{pricing.subtitle}</p> : null}
            {dbUnavailable ? (
              <ServiceUnavailable />
            ) : plans.length === 0 ? (
              <p className="text-subtle">تعرفه‌ای ثبت نشده است.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {plans.map((plan) => (
                  <article
                    key={plan.id}
                    className="flex flex-col gap-3 rounded-2xl border-2 border-[#056FDF]/25 bg-surface p-6 shadow-lg transition hover:-translate-y-1 hover:shadow-xl"
                  >
                    <Icon name="plans" size={24} className="text-[#056FDF]" label="پلن" />
                    <h3 className="text-xl font-bold">{plan.nameFa}</h3>
                    <Badge>{tier(plan.code, plan.maxFollowers, plan.minFollowers)}</Badge>
                    <p className="text-3xl font-extrabold tabular-nums text-[#056FDF] dark:text-[#09C7FF]">
                      {formatRialAsToman(plan.priceRial)}
                    </p>
                    <p className="text-sm text-muted">
                      {toPersianDigits(String(plan.maxInstagramAccounts))} حساب ·{' '}
                      {toPersianDigits(String(plan.durationDays))} روز
                    </p>
                    <Link href="/login" className="mt-auto inline-flex min-h-11 items-center font-semibold text-[#056FDF] dark:text-[#09C7FF]">
                      شروع با این پلن
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : null}

      {forWhom ? (
        <SectionBlock id="for_whom">
          <h2 className="text-3xl font-extrabold">{forWhom.title}</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {forWhom.bullets.map((item) => (
              <ForWhomCard key={item} text={item} />
            ))}
          </div>
        </SectionBlock>
      ) : null}

      <PartnersRow cms={cms} />

      {iran ? (
        <SectionBlock id="iran_business" className="bg-[#021739] text-white">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-3xl font-extrabold">{iran.title}</h2>
              {iran.subtitle ? <p className="mt-3 text-lg text-white">{iran.subtitle}</p> : null}
              {iran.body ? <p className="mt-4 leading-8 text-white">{iran.body}</p> : null}
              <ul className="mt-6 flex flex-col gap-2">
                {iran.bullets.map((b) => (
                  <li key={b} className="flex gap-2 text-white">
                    <Icon name="check" size={18} className="shrink-0 text-[#09C7FF]" />
                    {b}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative flex h-48 items-center justify-center rounded-3xl border border-white/20 bg-gradient-to-br from-[#056FDF]/40 to-[#09C7FF]/20 md:h-64">
              <Icon name="dashboard" size={24} className="size-16 text-white" label="نمای کسب‌وکار ایرانی" />
            </div>
          </div>
        </SectionBlock>
      ) : null}

      {faqSection ? (
        <SectionBlock id="faq">
          <h2 className="text-3xl font-extrabold">{faqSection.title}</h2>
          {faqSection.subtitle ? <p className="mt-2 text-subtle">{faqSection.subtitle}</p> : null}
          {faqSection.body ? <p className="mt-2 text-sm text-muted">{faqSection.body}</p> : null}
          <div className="mt-6 flex flex-col gap-3">
            {faq.map((item) => (
              <details key={item.question} className="group rounded-2xl border border-border bg-surface p-4 shadow-sm open:border-[#056FDF]/40">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-semibold">
                  {item.question}
                  <Icon name="chevronLeft" size={20} className="text-muted transition group-open:-rotate-90" />
                </summary>
                <p className="mt-2 text-sm leading-8 text-subtle">{item.answer}</p>
              </details>
            ))}
          </div>
          {faqSection.ctaLabel && faqSection.ctaHref ? (
            <Link href={faqSection.ctaHref} className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-[#056FDF] px-6 font-semibold text-[#056FDF] dark:text-[#09C7FF]">
              <Icon name="help" size={20} />
              {faqSection.ctaLabel}
            </Link>
          ) : null}
        </SectionBlock>
      ) : null}

      <NewsStrip cms={cms} />

      <HomeFloatingActions cms={cms} consult={consult} />
    </>
  );
}

function HeroCopy({ hero }: { hero: HomeSectionView }) {
  return (
    <div className="flex flex-col gap-5">
      <Badge className="w-fit border-[#056FDF]/40 bg-surface text-foreground">پیام‌رسانی حرفه‌ای اینستاگرام</Badge>
      <h1 className="text-4xl font-extrabold leading-tight text-foreground md:text-5xl">{hero.title}</h1>
      <p className="text-xl text-subtle">{hero.subtitle}</p>
      <div className="flex flex-wrap gap-3 pt-2">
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
          مشاهده تعرفه
        </a>
      </div>
    </div>
  );
}

function WhyUsCopy({ why }: { why: HomeSectionView }) {
  return (
    <div>
      <h2 className="text-3xl font-extrabold md:text-4xl">{why.title}</h2>
      {why.subtitle ? <p className="mt-3 text-lg text-subtle">{why.subtitle}</p> : null}
      {why.body ? <p className="mt-4 leading-8">{why.body}</p> : null}
      <ul className="mt-6 flex flex-col gap-3">
        {why.bullets.map((b) => (
          <li key={b} className="flex gap-3 rounded-xl bg-surface-sunken p-3 text-sm">
            <Icon name="admin" size={20} className="shrink-0 text-[#056FDF]" />
            {b}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ConsultCopy({ consult }: { consult: HomeSectionView }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-3xl font-extrabold md:text-4xl">{consult.title}</h2>
      {consult.subtitle ? <p className="mt-2 text-lg text-white">{consult.subtitle}</p> : null}
      {consult.body ? <p className="mt-2 text-white">{consult.body}</p> : null}
    </div>
  );
}

function ForWhomCard({ text }: { text: string }) {
  return (
    <div className="flex gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <Icon name="users" size={24} className="shrink-0 text-[#09C7FF]" label={text} />
      <p className="font-medium leading-8">{text}</p>
    </div>
  );
}

function IllustrationPanel() {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#056FDF]/20 bg-gradient-to-bl from-[#056FDF]/10 to-[#09C7FF]/5 p-6 shadow-inner">
      <div className="grid grid-cols-2 gap-3">
        {['dashboard', 'automations', 'chart', 'consent'].map((icon) => (
          <div
            key={icon}
            className="flex flex-col items-center gap-2 rounded-2xl bg-surface/90 p-4 shadow"
          >
            <Icon name={icon as 'dashboard' | 'automations' | 'chart' | 'consent'} size={24} className="text-[#056FDF]" />
            <span className="h-2 w-16 rounded-full bg-surface-sunken" aria-hidden />
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-muted">نمای شماتیک پنل — بدون دادهٔ زنده</p>
    </div>
  );
}

function VideoStylePanel({
  mediaUrl,
  alt,
  body,
}: {
  mediaUrl: string | null;
  alt: string;
  body: string;
}) {
  if (mediaUrl) {
    return (
      <Framed>
        <CmsVideo mediaUrl={mediaUrl} />
        {body ? <p className="text-sm text-subtle">{body}</p> : null}
      </Framed>
    );
  }
  return (
    <Framed>
      <div className="relative flex aspect-video flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-[#021739]/10 bg-gradient-to-br from-[#021739] to-[#056FDF] text-white shadow-2xl">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #09C7FF, transparent 50%)' }} />
        <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-white/20 backdrop-blur">
          <Icon name="arrowLeft" size={24} className="rotate-180 text-white" label="پخش" />
        </span>
        <p className="text-lg font-bold">ویدیوی معرفی محصول</p>
        <p className="mt-2 max-w-xs text-center text-sm text-white">{alt}</p>
      </div>
      {body ? <p className="text-sm text-subtle">{body}</p> : null}
    </Framed>
  );
}

function CmsVideo({ mediaUrl }: { mediaUrl: string }) {
  if (mediaUrl.includes('youtube') || mediaUrl.includes('youtu.be')) {
    return (
      <iframe
        title="ویدیوی معرفی"
        src={mediaUrl}
        className="aspect-video w-full rounded-3xl border-0 shadow-xl"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return (
    <video controls className="aspect-video w-full rounded-3xl shadow-xl" src={mediaUrl}>
      <track kind="captions" />
    </video>
  );
}