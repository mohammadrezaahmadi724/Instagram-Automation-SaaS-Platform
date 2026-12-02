'use client';

import { Button, Input, toast } from '@directora/ui';
import { useCallback, useEffect, useState } from 'react';
import { toPersianDigits } from '@directora/core';

type QuestionRow = { question: string };

export function IceBreakerEditor() {
  const [questions, setQuestions] = useState<QuestionRow[]>([{ question: '' }]);
  const [mode, setMode] = useState('mock');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const response = await fetch('/api/instagram/ice-breakers');
    const body = (await response.json().catch(() => null)) as {
      questions?: { question: string }[];
      mode?: string;
    } | null;
    if (!response.ok || !body) {
      toast.error('بارگذاری Ice Breaker ممکن نشد');
      setLoading(false);
      return;
    }
    setMode(body.mode ?? 'mock');
  setQuestions(
      body.questions?.length
        ? body.questions.map((q) => ({ question: q.question }))
        : [{ question: '' }],
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  function updateQuestion(index: number, value: string) {
    setQuestions((prev) => prev.map((row, i) => (i === index ? { question: value } : row)));
  }

  function addQuestion() {
    if (questions.length >= 4) return;
    setQuestions((prev) => [...prev, { question: '' }]);
  }

  function removeQuestion(index: number) {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  }

  async function save() {
    setSaving(true);
    const payload = {
      questions: questions.map((q) => q.question.trim()).filter(Boolean).map((question) => ({ question })),
    };
    const response = await fetch('/api/instagram/ice-breakers', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => ({}))) as {
      metaSync?: { synced?: boolean; mode?: string; reason?: string };
    };
    setSaving(false);
    if (!response.ok) {
      toast.error('ذخیره Ice Breaker ممکن نشد (حداکثر ۴ سوال)');
      return;
    }
    if (body.metaSync?.synced === false) {
      toast.error('ذخیرهٔ محلی انجام شد ولی انتشار به Meta ناموفق بود.');
    } else if (body.metaSync?.synced) {
      toast.success(
        body.metaSync.mode === 'live'
          ? 'سوالات ذخیره و به Graph API ارسال شد.'
          : 'سوالات ذخیره شد (mock).',
      );
    } else {
      toast.success(
        mode === 'mock'
          ? 'سوالات در پایگاه ذخیره شد؛ انتشار Graph API در حالت mock شبیه‌سازی می‌شود.'
          : 'سوالات ذخیره شد',
      );
    }
    void load();
  }

  if (loading) {
    return <p className="text-sm text-muted">در حال بارگذاری…</p>;
  }

  return (
    <div className="flex flex-col gap-4" data-testid="ice-breaker-editor">
      <p className="text-sm text-muted">
        حداکثر {toPersianDigits('4')} سوال — حالت API: <strong>{mode}</strong>
      </p>
      <ul className="flex flex-col gap-3">
        {questions.map((row, index) => (
          <li key={index} className="flex flex-wrap items-end gap-2">
            <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-sm">
              سوال {toPersianDigits(String(index + 1))}
              <Input
                value={row.question}
                maxLength={80}
                onChange={(e) => updateQuestion(index, e.target.value)}
                placeholder="مثلاً ساعات کاری؟"
              />
            </label>
            {questions.length > 1 ? (
              <Button type="button" variant="outline" onClick={() => removeQuestion(index)}>
                حذف
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      {questions.length < 4 ? (
        <Button type="button" variant="outline" onClick={addQuestion}>
          افزودن سوال
        </Button>
      ) : null}
      <Button type="button" disabled={saving} onClick={() => void save()}>
        ذخیره Ice Breaker
      </Button>
    </div>
  );
}