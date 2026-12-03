'use client';

import type { SiteFooterContent, SiteFooterLink } from '@directora/core';
import { Button, FormField, Input, Textarea, toast } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

function LinkEditor({
  title,
  links,
  onChange,
}: {
  title: string;
  links: SiteFooterLink[];
  onChange: (links: SiteFooterLink[]) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2 rounded-lg border border-border p-4">
      <legend className="px-1 font-semibold">{title}</legend>
      {links.map((link, index) => (
        <div key={index} className="grid gap-2 md:grid-cols-2">
          <Input
            aria-label={`${title} برچسب ${index + 1}`}
            value={link.label}
            onChange={(e) => {
              const next = [...links];
              next[index] = { ...link, label: e.target.value };
              onChange(next);
            }}
          />
          <Input
            aria-label={`${title} لینک ${index + 1}`}
            dir="ltr"
            value={link.href}
            onChange={(e) => {
              const next = [...links];
              next[index] = { ...link, href: e.target.value };
              onChange(next);
            }}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        onClick={() => onChange([...links, { label: '', href: '' }])}
      >
        افزودن لینک
      </Button>
    </fieldset>
  );
}

export function FooterSettingsPanel({ initial }: { initial: SiteFooterContent }) {
  const router = useRouter();
  const [footer, setFooter] = useState(initial);
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    const csrf = await fetchCsrfToken();
    if (!csrf) {
      toast.error('توکن امنیتی در دسترس نیست');
      setPending(false);
      return;
    }
    const response = await fetch('/api/admin/settings/footer', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify(footer),
    });
    setPending(false);
    if (!response.ok) {
      toast.error('ذخیره ممکن نشد');
      return;
    }
    toast.success('فوتر ذخیره شد');
    router.refresh();
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <p className="text-sm text-muted">
        کلید <code dir="ltr">site.footer</code> — لینک‌های خالی نادیده گرفته می‌شوند.
      </p>
      <FormField id="intro" label="معرفی کوتاه">
        {(props) => (
          <Textarea
            {...props}
            rows={3}
            value={footer.intro ?? ''}
            onChange={(e) => setFooter({ ...footer, intro: e.target.value })}
          />
        )}
      </FormField>
      <LinkEditor
        title="محصول"
        links={footer.productLinks ?? []}
        onChange={(productLinks) => setFooter({ ...footer, productLinks })}
      />
      <LinkEditor
        title="شرکت"
        links={footer.companyLinks ?? []}
        onChange={(companyLinks) => setFooter({ ...footer, companyLinks })}
      />
      <LinkEditor
        title="قوانین"
        links={footer.legalLinks ?? []}
        onChange={(legalLinks) => setFooter({ ...footer, legalLinks })}
      />
      <Button type="button" loading={pending} onClick={() => void save()}>
        ذخیره
      </Button>
    </div>
  );
}