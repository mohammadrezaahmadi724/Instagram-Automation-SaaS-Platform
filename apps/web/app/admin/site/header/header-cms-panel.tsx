'use client';

import { homeSectionIds, type SiteHeaderContent, type SiteHeaderNavItem } from '@directora/core';
import { Button, Input, Label, Switch, toast } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { SiteCmsPreviewLink, SiteCmsPublishButton } from '../../../../src/admin/site-cms-actions';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

export function HeaderCmsPanel({
  initial,
  publishedHasSupportLink = true,
}: {
  initial: SiteHeaderContent;
  publishedHasSupportLink?: boolean;
}) {
  const router = useRouter();
  const [header, setHeader] = useState<SiteHeaderContent>(initial);
  const [pending, setPending] = useState(false);

  function patchNav(index: number, patch: Partial<SiteHeaderNavItem>) {
    const navItems = [...header.navItems];
    const current = navItems[index];
    if (!current) return;
    navItems[index] = { ...current, ...patch };
    setHeader({ ...header, navItems });
  }

  async function saveDraft() {
    setPending(true);
    const csrf = await fetchCsrfToken();
    if (!csrf) {
      toast.error('توکن امنیتی در دسترس نیست');
      setPending(false);
      return;
    }
    const response = await fetch('/api/admin/site/header', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify(header),
    });
    setPending(false);
    if (!response.ok) {
      toast.error('ذخیرهٔ پیش‌نویس هدر ممکن نشد');
      return;
    }
    toast.success('پیش‌نویس هدر ذخیره شد');
    router.refresh();
  }

  const login = header.loginCta;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted">
        کلید تنظیمات: <code dir="ltr">site.header</code> — آیتم‌های غیرفعال یا خالی در سایت نمایش داده نمی‌شوند.
      </p>
      {!publishedHasSupportLink ? (
        <p className="rounded-lg border border-warning bg-warning/10 px-3 py-2 text-sm text-warning-foreground" role="status">
          نسخهٔ <strong>منتشرشده</strong> هنوز لینک «حمایت از سازنده» (<code dir="ltr">/support-us</code>) ندارد. پیش‌نویس را
          ذخیره و
          انتشار دهید، یا seed/migration بک‌فیل را اجرا کنید.
        </p>
      ) : null}

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">آیتم‌های منو</h2>
        {header.navItems.map((item, index) => (
          <div key={index} className="grid gap-2 rounded-lg border border-border p-3 md:grid-cols-6 md:items-end">
            <div className="flex flex-col gap-1 md:col-span-2">
              <Label>عنوان</Label>
              <Input
                aria-label={`عنوان منو ${index + 1}`}
                value={item.label}
                onChange={(e) => patchNav(index, { label: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1 md:col-span-2">
              <Label>لینک</Label>
              <Input
                aria-label={`لینک منو ${index + 1}`}
                value={item.href}
                onChange={(e) => patchNav(index, { href: e.target.value })}
                dir="ltr"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label>ترتیب</Label>
              <Input
                type="number"
                aria-label={`ترتیب منو ${index + 1}`}
                value={item.sortOrder}
                onChange={(e) => patchNav(index, { sortOrder: Number(e.target.value) || 0 })}
              />
            </div>
            <SwitchRow label="فعال" checked={item.enabled} onChange={(v) => patchNav(index, { enabled: v })} />
            <SwitchRow
              label="موبایل"
              checked={item.showOnMobile}
              onChange={(v) => patchNav(index, { showOnMobile: v })}
            />
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            setHeader({
              ...header,
              navItems: [
                ...header.navItems,
                {
                  label: '',
                  href: '/',
                  enabled: true,
                  showOnMobile: true,
                  sortOrder: header.navItems.length,
                },
              ],
            })
          }
        >
          افزودن لینک منو
        </Button>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">دکمهٔ ورود / CTA اصلی</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <Label>برچسب مهمان</Label>
            <Input
              aria-label="برچسب CTA مهمان"
              value={login.guestLabel}
              onChange={(e) => setHeader({ ...header, loginCta: { ...login, guestLabel: e.target.value } })}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label>لینک مهمان</Label>
            <Input
              aria-label="لینک CTA مهمان"
              value={login.guestHref}
              onChange={(e) => setHeader({ ...header, loginCta: { ...login, guestHref: e.target.value } })}
              dir="ltr"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label>برچسب پس از ورود</Label>
            <Input
              aria-label="برچسب CTA پس از ورود"
              value={login.authedLabel}
              onChange={(e) => setHeader({ ...header, loginCta: { ...login, authedLabel: e.target.value } })}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label>لینک پس از ورود</Label>
            <Input
              aria-label="لینک CTA پس از ورود"
              value={login.authedHref}
              onChange={(e) => setHeader({ ...header, loginCta: { ...login, authedHref: e.target.value } })}
              dir="ltr"
            />
          </div>
        </div>
        <SwitchRow
          label="نمایش دکمهٔ ورود"
          checked={login.enabled}
          onChange={(checked) => setHeader({ ...header, loginCta: { ...login, enabled: checked } })}
        />
        <SwitchRow
          label="نمایش در موبایل (ورود)"
          checked={login.showOnMobile}
          onChange={(checked) => setHeader({ ...header, loginCta: { ...login, showOnMobile: checked } })}
        />
        <SwitchRow
          label="نمایش در دسکتاپ (ورود)"
          checked={login.showOnDesktop}
          onChange={(checked) => setHeader({ ...header, loginCta: { ...login, showOnDesktop: checked } })}
        />
      </section>

      <div className="flex flex-wrap gap-3">
        <Button disabled={pending} onClick={() => void saveDraft()}>
          {pending ? 'در حال ذخیره…' : 'ذخیره پیش‌نویس'}
        </Button>
        <SiteCmsPublishButton
          publishUrl="/api/admin/site/header/publish"
          pending={pending}
          setPending={setPending}
          onPublished={() => {
            toast.success('هدر منتشر شد');
            router.refresh();
          }}
        />
        <SiteCmsPreviewLink />
      </div>

      <p className="text-xs text-muted">
        شناسه‌های بخش صفحهٔ اصلی (برای ترتیب در صفحهٔ home): {homeSectionIds.join(', ')}
      </p>
    </div>
  );
}

function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  const id = `switch-${label}`;
  return (
    <div className="flex items-center gap-2 text-sm">
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-label={label} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
}