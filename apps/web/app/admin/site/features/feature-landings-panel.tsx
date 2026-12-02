'use client';

import { Badge, Button, Input, Select, SelectItem, Textarea, toast } from '@directora/ui';
import { useState } from 'react';

type Feature = {
  id: string;
  slug: string;
  titleFa: string;
  status: 'DRAFT' | 'PUBLISHED';
  excerpt: string | null;
  bodyHtml: string;
  metaTitle: string | null;
  metaDescription: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  blogLinkSlug: string | null;
  sortOrder: number;
};

export function FeatureLandingsPanel({ initial }: { initial: Feature[] }) {
  const [rows, setRows] = useState(initial);
  const [editing, setEditing] = useState<Feature | null>(null);

  async function save(feature: Feature) {
    const response = await fetch(`/api/admin/site/features/${feature.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(feature),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      toast.error(body.error ?? 'ذخیره ممکن نشد');
      return;
    }
    toast.success('ذخیره شد');
    setRows((current) => current.map((row) => (row.id === feature.id ? feature : row)));
    setEditing(null);
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <Input value={editing.titleFa} onChange={(e) => setEditing({ ...editing, titleFa: e.target.value })} aria-label="عنوان" />
        <Input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} aria-label="slug" dir="ltr" />
        <Textarea value={editing.bodyHtml} onChange={(e) => setEditing({ ...editing, bodyHtml: e.target.value })} aria-label="متن" className="min-h-40 font-mono text-sm" dir="ltr" />
        <Select label="وضعیت" value={editing.status} onValueChange={(v) => setEditing({ ...editing, status: v as Feature['status'] })}>
          <SelectItem value="DRAFT">پیش‌نویس</SelectItem>
          <SelectItem value="PUBLISHED">منتشرشده</SelectItem>
        </Select>
        <Input value={editing.ctaHref ?? ''} onChange={(e) => setEditing({ ...editing, ctaHref: e.target.value })} aria-label="لینک CTA" dir="ltr" />
        <Input value={editing.blogLinkSlug ?? ''} onChange={(e) => setEditing({ ...editing, blogLinkSlug: e.target.value })} aria-label="slug وبلاگ" dir="ltr" />
        <div className="flex gap-2">
          <Button onClick={() => void save(editing)}>ذخیره</Button>
          <Button variant="outline" onClick={() => setEditing(null)}>
            انصراف
          </Button>
          <a className="text-sm text-link self-center" href={`/features/${editing.slug}?preview=1`} target="_blank" rel="noreferrer">
            پیش‌نمایش
          </a>
        </div>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3">
          <span>
            {row.titleFa} <Badge variant={row.status === 'PUBLISHED' ? 'success' : 'neutral'}>{row.status === 'PUBLISHED' ? 'منتشر' : 'پیش‌نویس'}</Badge>
          </span>
          <Button size="sm" variant="outline" onClick={() => setEditing(row)}>
            ویرایش
          </Button>
        </li>
      ))}
    </ul>
  );
}