'use client';

import { Badge, Button, toast } from '@directora/ui';
import { useCallback, useMemo, useState } from 'react';
import type { MetaAdminStatus, WebhookVerifyResult } from '../../../../src/admin/meta-service';
import {
  META_GUIDE_DISCLAIMER,
  META_GUIDE_PROGRESS_KEY,
  META_GUIDE_STEPS,
  type MetaGuideStep,
} from '../../../../src/admin/meta-guide-content';
import type { SensitiveVarKey, VarState } from '../../../../src/admin/meta-status';
import { postWithCsrf } from '../../../../src/auth/client-auth';

const varLabels: Record<SensitiveVarKey, string> = {
  META_APP_ID: 'META_APP_ID',
  META_APP_SECRET: 'META_APP_SECRET',
  META_WEBHOOK_VERIFY_TOKEN: 'META_WEBHOOK_VERIFY_TOKEN',
  META_LOGIN_MODE: 'META_LOGIN_MODE',
  ENCRYPTION_KEY: 'ENCRYPTION_KEY',
  ENCRYPTION_KEY_ID: 'ENCRYPTION_KEY_ID',
};

const varStateLabel: Record<VarState, string> = {
  set: 'تنظیم‌شده',
  missing: 'تنظیم‌نشده',
  placeholder: 'placeholder',
};

function CopyRow({ label, value }: { label: string; value: string }) {
  const [live, setLive] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} کپی شد`);
      setLive(`${label} در کلیپ‌بورد است`);
    } catch {
      toast.error('کپی ممکن نشد');
      setLive('کپی ناموفق بود');
    }
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="break-all font-mono text-xs text-subtle" dir="ltr">
          {value}
        </p>
      </div>
      <Button type="button" variant="outline" className="shrink-0" onClick={() => void copy()}>
        کپی
      </Button>
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
    </div>
  );
}

function guideCopyValue(
  key: NonNullable<MetaGuideStep['copyKeys']>[number],
  status: MetaAdminStatus,
): string {
  if (key === 'scopes') return status.scopes.join(', ');
  if (key === 'webhookFields') return status.webhookFields.join(', ');
  return status.urls[key];
}

export function MetaSettingsPanel({ initial }: { initial: MetaAdminStatus }) {
  const [status, setStatus] = useState(initial);
  const [tokenDraft, setTokenDraft] = useState('');
  const [verify, setVerify] = useState<WebhookVerifyResult | null>(null);
  const [verifyPending, setVerifyPending] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(META_GUIDE_PROGRESS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const persistDone = useCallback((next: Record<string, boolean>) => {
    setDone(next);
    try {
      localStorage.setItem(META_GUIDE_PROGRESS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const hostWarning = useMemo(() => {
    if (status.https && status.hostKind === 'domain') return null;
    return 'Meta برای OAuth و webhook به HTTPS با دامنهٔ معتبر نیاز دارد. آدرس IP یا HTTP برای اتصال واقعی کافی نیست. تا تعیین دامنه (ADR-016) و فعال‌شدن Caddy، اتصال زنده ممکن نیست.';
  }, [status.hostKind, status.https]);

  function generateToken() {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    setTokenDraft(hex);
  }

  async function runWebhookTest() {
    setVerifyPending(true);
    setVerify(null);
    const response = await postWithCsrf('/api/admin/meta/test-webhook-verify');
    const body = (await response.json().catch(() => null)) as WebhookVerifyResult | null;
    setVerifyPending(false);
    if (!body) {
      toast.error('پاسخ نامعتبر');
      return;
    }
    setVerify(body);
    if (body.ok) toast.success('تست webhook موفق بود');
    else toast.error('تست webhook ناموفق بود');
  }

  async function refreshStatus() {
    const response = await fetch('/api/admin/meta/status');
    if (!response.ok) return;
    const body = (await response.json()) as MetaAdminStatus;
    setStatus(body);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 pb-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">راهنمای اتصال Meta</h1>
        <p className="text-sm text-subtle">
          وضعیت زندهٔ env (بدون نمایش secret) و آدرس‌های محاسبه‌شده از APP_URL.
        </p>
      </header>

      {hostWarning ? (
        <p
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-100"
          role="alert"
        >
          {hostWarning}{' '}
          <span className="font-mono text-xs" dir="ltr">
            APP_URL={status.appUrl}
          </span>
        </p>
      ) : (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm" role="status">
          APP_URL با HTTPS و دامنه تنظیم شده است:{' '}
          <span className="font-mono" dir="ltr">
            {status.appUrl}
          </span>
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">وضعیت متغیرها</h2>
        <ul className="grid gap-2">
          {(Object.keys(varLabels) as SensitiveVarKey[]).map((key) => (
            <li
              key={key}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <span className="font-mono text-xs" dir="ltr">
                {varLabels[key]}
              </span>
              <Badge variant={status.vars[key] === 'set' ? 'success' : 'warning'}>
                {varStateLabel[status.vars[key]]}
              </Badge>
            </li>
          ))}
          <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
            <span className="font-mono text-xs" dir="ltr">
              META_OAUTH_REDIRECT_URI
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {status.oauthRedirectConfigured ? (
                <span className="max-w-xs truncate font-mono text-xs text-subtle" dir="ltr">
                  {status.oauthRedirectConfigured}
                </span>
              ) : null}
              <Badge
                variant={
                  status.oauthRedirectCompare === 'match'
                    ? 'success'
                    : status.oauthRedirectCompare === 'mismatch'
                      ? 'warning'
                      : 'warning'
                }
              >
                {status.oauthRedirectCompare === 'match'
                  ? 'مطابق محاسبه'
                  : status.oauthRedirectCompare === 'mismatch'
                    ? 'متفاوت از محاسبه'
                    : 'پیش‌فرض از APP_URL'}
              </Badge>
            </div>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
            <span className="font-mono text-xs" dir="ltr">
              INSTAGRAM_API_MODE
            </span>
            <Badge variant={status.modes.instagramApi === 'live' ? 'success' : 'warning'}>
              {status.modes.instagramApi}
            </Badge>
          </li>
        </ul>
        <Button type="button" variant="outline" onClick={() => void refreshStatus()}>
          به‌روزرسانی وضعیت
        </Button>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">آدرس‌های قابل کپی</h2>
        <CopyRow label="OAuth Redirect URI" value={status.urls.oauthRedirect} />
        <CopyRow label="Webhook callback" value={status.urls.webhook} />
        <CopyRow label="Deauthorize callback" value={status.urls.deauthorize} />
        <CopyRow label="Data deletion request" value={status.urls.dataDeletion} />
        <CopyRow label="Privacy" value={status.urls.privacy} />
        <CopyRow label="Terms" value={status.urls.terms} />
        <CopyRow label="Data deletion instructions" value={status.urls.dataDeletionInstructions} />
      </section>

      <section className="flex flex-col gap-3 rounded-lg border border-dashed border-border p-4">
        <h2 className="text-lg font-semibold">ساخت توکن تأیید webhook</h2>
        <p className="text-sm text-subtle">
          توکن در مرورگر ساخته می‌شود و به سرور فرستاده نمی‌شود. مقدار را در .env سرور به‌عنوان
          META_WEBHOOK_VERIFY_TOKEN بگذارید، همان را در Meta وارد کنید و سرویس‌ها را ری‌استارت کنید.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={generateToken}>
            تولید توکن تصادفی
          </Button>
          {tokenDraft ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                void navigator.clipboard.writeText(tokenDraft).then(() => toast.success('توکن کپی شد'));
              }}
            >
              کپی توکن
            </Button>
          ) : null}
        </div>
        {tokenDraft ? (
          <p className="break-all font-mono text-xs" dir="ltr">
            {tokenDraft}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <h2 className="text-lg font-semibold">تست تأیید webhook</h2>
        <p className="text-sm text-subtle">
          سرور یک GET واقعی به آدرس webhook محاسبه‌شده می‌زند (نه ورودی کاربر). این مسیر سرور→خودش را
          می‌سنجد و ثابت نمی‌کند Meta از اینترنت به شما می‌رسد.
        </p>
        <Button type="button" disabled={verifyPending} onClick={() => void runWebhookTest()}>
          {verifyPending ? 'در حال تست…' : 'تست تأیید webhook'}
        </Button>
        {verify?.warning ? <p className="text-sm text-amber-700 dark:text-amber-200">{verify.warning}</p> : null}
        {verify ? (
          <ul className="flex flex-col gap-2 text-sm">
            {verify.steps.map((step) => (
              <li key={step.id} className="flex gap-2">
                <Badge variant={step.ok ? 'success' : 'warning'}>{step.ok ? '✓' : '✗'}</Badge>
                <span>{step.detail}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">راهنمای گام‌به‌گام</h2>
        <p className="text-xs text-muted">{META_GUIDE_DISCLAIMER}</p>
        <p className="text-xs text-muted">چک‌باکس‌ها فقط در همین مرورگر (localStorage) ذخیره می‌شوند.</p>
        <ol className="flex flex-col gap-4">
          {META_GUIDE_STEPS.map((step) => (
            <li key={step.id} className="rounded-lg border border-border p-4">
              <GuideStepContent
                step={step}
                checked={Boolean(done[step.id])}
                onToggle={(value) => persistDone({ ...done, [step.id]: value })}
                status={status}
              />
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function GuideStepContent({
  step,
  checked,
  onToggle,
  status,
}: {
  step: (typeof META_GUIDE_STEPS)[number];
  checked: boolean;
  onToggle: (value: boolean) => void;
  status: MetaAdminStatus;
}) {
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-base font-semibold">{step.title}</h3>
        <label className="flex items-center gap-2 text-xs text-subtle">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => onToggle(event.target.checked)}
          />
          انجام شد
        </label>
      </div>
      <p className="mt-2 text-sm text-subtle">{step.body}</p>
      {step.copyKeys?.map((key) => {
        const value = guideCopyValue(key, status);
        const label =
          key === 'scopes'
            ? 'Scopes'
            : key === 'webhookFields'
              ? 'Webhook fields'
              : key;
        return <CopyRow key={key} label={label} value={value} />;
      })}
      <a
        href={step.docUrl}
        className="mt-2 inline-flex text-sm text-link"
        target="_blank"
        rel="noreferrer"
      >
        مستند رسمی Meta
      </a>
    </>
  );
}