'use client';

import type { AboutCmsDocument } from '@directora/core';
import { Button, FormField, Input, Textarea, toast } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { SiteCmsPreviewLink, SiteCmsPublishButton } from '../../../../src/admin/site-cms-actions';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

function SectionFields({
  label,
  section,
  onChange,
}: {
  label: string;
  section?: AboutCmsDocument['intro'];
  onChange: (value: NonNullable<AboutCmsDocument['intro']>) => void;
}) {
  const current = section ?? {};
  return (
    <fieldset className="flex flex-col gap-2 rounded-lg border border-border p-4">
      <legend className="px-1 font-semibold">{label}</legend>
      <FormField id={`${label}-title`} label="عنوان بخش">
        {(props) => (
          <Input
            {...props}
            value={current.title ?? ''}
            onChange={(e) => onChange({ ...current, title: e.target.value })}
          />
        )}
      </FormField>
      <FormField id={`${label}-body`} label="متن">
        {(props) => (
          <Textarea
            {...props}
            rows={4}
            value={current.body ?? ''}
            onChange={(e) => onChange({ ...current, body: e.target.value })}
          />
        )}
      </FormField>
      <FormField id={`${label}-bullets`} label="گلوله‌ها (هر خط یک مورد)">
        {(props) => (
          <Textarea
            {...props}
            rows={3}
            value={(current.bullets ?? []).join('\n')}
            onChange={(e) =>
              onChange({
                ...current,
                bullets: e.target.value
                  .split('\n')
                  .map((line) => line.trim())
                  .filter(Boolean),
              })
            }
          />
        )}
      </FormField>
    </fieldset>
  );
}

export function AboutCmsPanel({ initial }: { initial: AboutCmsDocument }) {
  const router = useRouter();
  const [doc, setDoc] = useState<AboutCmsDocument>(initial);
  const [pending, setPending] = useState(false);

  async function saveDraft() {
    setPending(true);
    const csrf = await fetchCsrfToken();
    if (!csrf) {
      toast.error('توکن امنیتی در دسترس نیست');
      setPending(false);
      return;
    }
    const response = await fetch('/api/admin/site/about', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify(doc),
    });
    setPending(false);
    if (!response.ok) {
      toast.error('ذخیرهٔ پیش‌نویس ممکن نشد');
      return;
    }
    toast.success('پیش‌نویس ذخیره شد');
    router.refresh();
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <p className="text-sm text-muted">
        کلید <code dir="ltr">site.about</code>
      </p>
      <div className="flex flex-wrap gap-3">
        <SiteCmsPreviewLink href="/about?cms_preview=1" />
        <SiteCmsPublishButton
          publishUrl="/api/admin/site/about/publish"
          pending={pending}
          setPending={setPending}
          onPublished={() => router.refresh()}
        />
        <Button type="button" loading={pending} onClick={() => void saveDraft()}>
          ذخیرهٔ پیش‌نویس
        </Button>
      </div>
      <FormField id="heroTitle" label="عنوان صفحه">
        {(props) => (
          <Input
            {...props}
            value={doc.heroTitle ?? ''}
            onChange={(e) => setDoc({ ...doc, heroTitle: e.target.value })}
          />
        )}
      </FormField>
      <FormField id="heroSubtitle" label="زیرعنوان">
        {(props) => (
          <Input
            {...props}
            value={doc.heroSubtitle ?? ''}
            onChange={(e) => setDoc({ ...doc, heroSubtitle: e.target.value })}
          />
        )}
      </FormField>
      <SectionFields
        label="معرفی"
        section={doc.intro}
        onChange={(intro) => setDoc({ ...doc, intro })}
      />
      <SectionFields
        label="مأموریت"
        section={doc.mission}
        onChange={(mission) => setDoc({ ...doc, mission })}
      />
      <SectionFields
        label="چرا دایرکتورا"
        section={doc.whyDirectora}
        onChange={(whyDirectora) => setDoc({ ...doc, whyDirectora })}
      />
    </div>
  );
}