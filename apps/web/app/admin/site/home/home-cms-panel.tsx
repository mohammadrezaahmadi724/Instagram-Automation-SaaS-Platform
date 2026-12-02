'use client';

import { homeSectionIds, type HomeCmsDocument, type HomeCmsLink, type HomeSectionId } from '@directora/core';
import { Button, Input, Label, Switch, Textarea, toast } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { SiteCmsPreviewLink, SiteCmsPublishButton } from '../../../../src/admin/site-cms-actions';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

const labels: Record<HomeSectionId, string> = {
  hero: 'قهرمان (Hero)',
  pain_points: 'کارت‌های مسئله',
  how_it_works: 'چطور کار می‌کند',
  why_us: 'چرا ما',
  features: 'شش قابلیت',
  consult_cta: 'بنر مشاوره',
  activation_steps: 'مراحل فعال‌سازی',
  trial_card: 'دوره آزمایشی',
  pricing: 'تعرفه (متن بالای جدول)',
  for_whom: 'برای چه کسانی',
  iran_business: 'کسب‌وکار ایرانی',
  faq: 'سوالات + پشتیبانی',
};

function CmsLinksEditor({
  title,
  links,
  onChange,
}: {
  title: string;
  links: HomeCmsLink[];
  onChange: (links: HomeCmsLink[]) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-sunken/50 p-4">
      <h3 className="font-semibold">{title}</h3>
      {links.map((link, index) => (
        <div key={index} className="grid gap-2 rounded-lg border border-border bg-surface p-3 md:grid-cols-3">
          <div className="flex flex-col gap-1">
            <Label>برچسب</Label>
            <Input
              aria-label={`برچسب ${title} ${index + 1}`}
              value={link.label ?? ''}
              onChange={(e) => {
                const next = [...links];
                next[index] = { ...link, label: e.target.value };
                onChange(next);
              }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label>آدرس تصویر</Label>
            <Input
              aria-label={`آدرس تصویر ${title} ${index + 1}`}
              value={link.imageUrl ?? ''}
              onChange={(e) => {
                const next = [...links];
                next[index] = { ...link, imageUrl: e.target.value };
                onChange(next);
              }}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label>لینک</Label>
            <Input
              aria-label={`لینک ${title} ${index + 1}`}
              value={link.href ?? ''}
              onChange={(e) => {
                const next = [...links];
                next[index] = { ...link, href: e.target.value };
                onChange(next);
              }}
            />
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => onChange([...links, {}])}>
        افزودن ردیف
      </Button>
    </div>
  );
}

export function HomeCmsPanel({ initial }: { initial: HomeCmsDocument | null }) {
  const router = useRouter();
  const [cms, setCms] = useState<HomeCmsDocument>(initial ?? {});
  const [pending, setPending] = useState(false);
  const ids = useMemo(() => [...homeSectionIds], []);

  function patchSection(id: HomeSectionId, field: string, value: string | boolean | string[]) {
    setCms((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [id]: { ...prev.sections?.[id], [field]: value },
      },
    }));
  }

  async function save() {
    setPending(true);
    const csrf = await fetchCsrfToken();
    if (!csrf) {
      toast.error('توکن امنیتی در دسترس نیست');
      setPending(false);
      return;
    }
    const response = await fetch('/api/admin/site/home', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify(cms),
    });
    setPending(false);
    if (!response.ok) {
      toast.error('ذخیره CMS ممکن نشد');
      return;
    }
    toast.success('پیش‌نویس صفحهٔ اصلی ذخیره شد');
    router.refresh();
  }

  const promo = cms.promo ?? {};
  const floating = cms.floating ?? {};
  const footer = cms.footer ?? {};

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted">
        کلید <code dir="ltr">site.home</code> — بلوک‌های خالی مخفی می‌شوند. تعرفه از پلن‌های DB است.
      </p>
      <section className="flex flex-col gap-2 rounded-xl border border-border bg-surface-sunken/40 p-4">
        <Label htmlFor="section-order">ترتیب بخش‌ها (شناسه با کاما)</Label>
        <Input
          id="section-order"
          dir="ltr"
          value={(cms.sectionOrder ?? homeSectionIds).join(',')}
          onChange={(e) =>
            setCms({
              ...cms,
              sectionOrder: e.target.value
                .split(',')
                .map((part) => part.trim())
                .filter((part): part is HomeSectionId => homeSectionIds.includes(part as HomeSectionId)),
            })
          }
        />
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">نوار پرومو</h2>
        <div className="flex flex-col gap-1">
          <Label htmlFor="promo-text">متن</Label>
          <Input id="promo-text" value={promo.text ?? ''} onChange={(e) => setCms({ ...cms, promo: { ...promo, text: e.target.value } })} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="promo-href">لینک</Label>
          <Input id="promo-href" value={promo.href ?? ''} onChange={(e) => setCms({ ...cms, promo: { ...promo, href: e.target.value } })} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="promo-image">آدرس تصویر کوچک</Label>
          <Input id="promo-image" value={promo.imageUrl ?? ''} onChange={(e) => setCms({ ...cms, promo: { ...promo, imageUrl: e.target.value } })} />
        </div>
      </section>

      <CmsLinksEditor
        title="کاروسل برندها"
        links={cms.brands ?? []}
        onChange={(brands) => setCms({ ...cms, brands })}
      />
      <CmsLinksEditor
        title="همراهان"
        links={cms.partners ?? []}
        onChange={(partners) => setCms({ ...cms, partners })}
      />

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">اخبار</h2>
        {(cms.news ?? []).map((item, index) => (
          <div key={index} className="grid gap-2 rounded-lg border border-border p-3 md:grid-cols-2">
            <div className="flex flex-col gap-1">
              <Label>عنوان خبر</Label>
              <Input
                aria-label={`عنوان خبر ${index + 1}`}
                value={item.title ?? ''}
                onChange={(e) => {
                  const news = [...(cms.news ?? [])];
                  news[index] = { ...item, title: e.target.value };
                  setCms({ ...cms, news });
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label>تاریخ</Label>
              <Input
                aria-label={`تاریخ خبر ${index + 1}`}
                value={item.date ?? ''}
                onChange={(e) => {
                  const news = [...(cms.news ?? [])];
                  news[index] = { ...item, date: e.target.value };
                  setCms({ ...cms, news });
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label>خلاصه</Label>
              <Textarea
                aria-label={`خلاصه خبر ${index + 1}`}
                value={item.excerpt ?? ''}
                onChange={(e) => {
                  const news = [...(cms.news ?? [])];
                  news[index] = { ...item, excerpt: e.target.value };
                  setCms({ ...cms, news });
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label>لینک خبر</Label>
              <Input
                aria-label={`لینک خبر ${index + 1}`}
                value={item.href ?? ''}
                onChange={(e) => {
                  const news = [...(cms.news ?? [])];
                  news[index] = { ...item, href: e.target.value };
                  setCms({ ...cms, news });
                }}
              />
            </div>
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setCms({ ...cms, news: [...(cms.news ?? []), {}] })}>
          خبر جدید
        </Button>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">فوتر غنی</h2>
        <p className="text-xs text-muted">هر ستون فقط وقتی پر شود نمایش داده می‌شود.</p>
        <div className="flex flex-col gap-1">
          <Label htmlFor="footer-phone">تلفن تماس</Label>
          <Input
            id="footer-phone"
            value={footer.contact?.phone ?? ''}
            onChange={(e) =>
              setCms({
                ...cms,
                footer: { ...footer, contact: { ...footer.contact, phone: e.target.value } },
              })
            }
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="footer-email">ایمیل تماس</Label>
          <Input
            id="footer-email"
            value={footer.contact?.email ?? ''}
            onChange={(e) =>
              setCms({
                ...cms,
                footer: { ...footer, contact: { ...footer.contact, email: e.target.value } },
              })
            }
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="footer-address">آدرس</Label>
          <Textarea
            id="footer-address"
            value={footer.contact?.address ?? ''}
            onChange={(e) =>
              setCms({
                ...cms,
                footer: { ...footer, contact: { ...footer.contact, address: e.target.value } },
              })
            }
          />
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">دکمه‌های شناور</h2>
        <div className="flex flex-col gap-1">
          <Label htmlFor="float-whatsapp">لینک واتساپ</Label>
          <Input
            id="float-whatsapp"
            value={floating.whatsappHref ?? ''}
            onChange={(e) => setCms({ ...cms, floating: { ...floating, whatsappHref: e.target.value } })}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="float-phone">شماره تماس</Label>
          <Input
            id="float-phone"
            value={floating.phoneHref ?? ''}
            onChange={(e) => setCms({ ...cms, floating: { ...floating, phoneHref: e.target.value } })}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch
            checked={floating.showConsultCta !== false}
            onCheckedChange={(checked) => setCms({ ...cms, floating: { ...floating, showConsultCta: checked } })}
          />
          نمایش دکمه مشاوره شناور
        </label>
      </section>

      {ids.map((id) => {
        const section = cms.sections?.[id];
        return (
          <section key={id} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{labels[id]}</h2>
              <label className="flex items-center gap-2 text-sm">
                <span>نمایش</span>
                <Switch
                  checked={section?.enabled !== false}
                  onCheckedChange={(checked) => patchSection(id, 'enabled', checked)}
                />
              </label>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`${id}-title`}>تیتر</Label>
              <Input
                id={`${id}-title`}
                value={section?.title ?? ''}
                onChange={(e) => patchSection(id, 'title', e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`${id}-subtitle`}>زیرتیتر</Label>
              <Input
                id={`${id}-subtitle`}
                value={section?.subtitle ?? ''}
                onChange={(e) => patchSection(id, 'subtitle', e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`${id}-body`}>متن</Label>
              <Textarea
                id={`${id}-body`}
                value={section?.body ?? ''}
                onChange={(e) => patchSection(id, 'body', e.target.value)}
              />
            </div>
            {id === 'how_it_works' ? (
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${id}-media`}>آدرس ویدیو</Label>
                <Input
                  id={`${id}-media`}
                  value={section?.mediaUrl ?? ''}
                  onChange={(e) => patchSection(id, 'mediaUrl', e.target.value)}
                />
              </div>
            ) : null}
            <div className="flex flex-col gap-1">
              <Label htmlFor={`${id}-image`}>آدرس تصویر</Label>
              <Input
                id={`${id}-image`}
                value={section?.imageUrl ?? ''}
                onChange={(e) => patchSection(id, 'imageUrl', e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`${id}-bullets`}>گلوله‌ها (هر خط یک مورد)</Label>
              <Textarea
                id={`${id}-bullets`}
                value={(section?.bullets ?? []).join('\n')}
                onChange={(e) =>
                  patchSection(
                    id,
                    'bullets',
                    e.target.value
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean),
                  )
                }
              />
            </div>
          </section>
        );
      })}

      <div className="flex flex-wrap gap-3">
        <Button disabled={pending} onClick={save}>
          {pending ? 'در حال ذخیره…' : 'ذخیره پیش‌نویس'}
        </Button>
        <SiteCmsPublishButton
          publishUrl="/api/admin/site/home/publish"
          pending={pending}
          setPending={setPending}
          onPublished={() => {
            toast.success('صفحهٔ اصلی منتشر شد');
            router.refresh();
          }}
        />
        <SiteCmsPreviewLink />
      </div>
    </div>
  );
}