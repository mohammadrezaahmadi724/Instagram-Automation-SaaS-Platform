'use client';

import { Button, FormField, Input, Textarea, toast } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { SiteCmsPreviewLink, SiteCmsPublishButton } from './site-cms-actions';
import { fetchCsrfToken } from '../auth/client-auth';

export function SimpleSiteCmsPanel({
  settingKey,
  previewHref,
  saveUrl,
  publishUrl,
  initial,
  codeDefault,
}: {
  settingKey: string;
  previewHref: string;
  saveUrl: string;
  publishUrl: string;
  initial: { title?: string; body?: string };
  /** پیش‌فرض کد — فقط بارگذاری در فرم؛ انتشار دستی لازم است. */
  codeDefault?: { title?: string; body?: string };
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial.title ?? '');
  const [body, setBody] = useState(initial.body ?? '');
  const [pending, setPending] = useState(false);

  async function saveDraft() {
    setPending(true);
    const csrf = await fetchCsrfToken();
    if (!csrf) {
      toast.error('توکن امنیتی در دسترس نیست');
      setPending(false);
      return;
    }
    const response = await fetch(saveUrl, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ title, body }),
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
        کلید <code dir="ltr">{settingKey}</code> — پاراگراف‌ها با خط خالی جدا شوند.
      </p>
      <div className="flex flex-wrap gap-3">
        <SiteCmsPreviewLink href={previewHref} />
        <SiteCmsPublishButton publishUrl={publishUrl} pending={pending} setPending={setPending} onPublished={() => router.refresh()} />
        <Button type="button" loading={pending} onClick={() => void saveDraft()}>
          ذخیرهٔ پیش‌نویس
        </Button>
        {codeDefault ? (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => {
              setTitle(codeDefault.title ?? '');
              setBody(codeDefault.body ?? '');
              toast.info('پیش‌فرض کد در فرم است — ذخیرهٔ پیش‌نویس و سپس انتشار را بزنید');
            }}
          >
            بارگذاری پیش‌فرض کد در فرم
          </Button>
        ) : null}
      </div>
      <FormField id="title" label="عنوان">
        {(props) => <Input {...props} value={title} onChange={(e) => setTitle(e.target.value)} />}
      </FormField>
      <FormField id="body" label="متن">
        {(props) => (
          <Textarea {...props} rows={16} value={body} onChange={(e) => setBody(e.target.value)} />
        )}
      </FormField>
    </div>
  );
}