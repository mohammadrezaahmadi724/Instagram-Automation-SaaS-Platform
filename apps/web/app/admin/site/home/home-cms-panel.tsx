'use client';

import { homeSectionIds, type HomeCmsDocument, type HomeSectionId } from '@directora/core';
import { Button, Input, Label, Switch, Textarea, toast } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

const labels: Record<HomeSectionId, string> = {
  hero: 'قهرمان (Hero)',
  api_trust: 'اعتماد API',
  pain_points: 'دردگاه',
  product_overview: 'نمای کلی',
  how_it_works: 'نحوه کار',
  comment_to_dm: 'کامنت به دایرکت',
  dm_automation: 'دایرکت',
  story_replies: 'استوری',
  keyword_rules: 'انواع دستور',
  workspace_roles: 'تیم',
  security_vault: 'امنیت',
  meta_compliance: 'انطباق متا',
  reporting: 'گزارش',
  pricing: 'تعرفه (متن)',
  plan_highlights: 'نکات پلن',
  faq: 'FAQ (عنوان)',
  onboarding: 'راه‌اندازی',
  support: 'پشتیبانی',
  final_cta: 'CTA پایانی',
};

export function HomeCmsPanel({ initial }: { initial: HomeCmsDocument | null }) {
  const router = useRouter();
  const [cms, setCms] = useState<HomeCmsDocument>(initial ?? { sections: {} });
  const [pending, setPending] = useState(false);
  const ids = useMemo(() => [...homeSectionIds], []);

  function patchSection(id: HomeSectionId, field: string, value: string | boolean) {
    setCms((prev) => ({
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
    toast.success('محتوای صفحه اصلی ذخیره شد');
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted">
        بخش‌های خالی یا غیرفعال در صفحهٔ اصلی نمایش داده نمی‌شوند. تعرفه همچنان از پلن‌های فعال DB است.
      </p>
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
                rows={3}
                value={section?.body ?? ''}
                onChange={(e) => patchSection(id, 'body', e.target.value)}
              />
            </div>
          </section>
        );
      })}
      <Button type="button" disabled={pending} onClick={() => void save()}>
        ذخیره تغییرات
      </Button>
    </div>
  );
}