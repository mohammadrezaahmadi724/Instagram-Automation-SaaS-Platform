'use client';

import { Badge, Button, FormField, Input, toast } from '@directora/ui';
import Link from 'next/link';
import { useState } from 'react';
import type { MetaIntegrationAdminDto } from '../../../../src/integrations/meta-integration-service';
import { postWithCsrf, putWithCsrf } from '../../../../src/auth/client-auth';
import {
  META_GUIDE_DISCLAIMER,
  META_GUIDE_STEPS,
} from '../../../../src/admin/meta-guide-content';

function CopyRow({ label, value }: { label: string; value: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} کپی شد`);
    } catch {
      toast.error('کپی ممکن نشد');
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
      <Button type="button" variant="outline" size="sm" onClick={() => void copy()}>
        کپی
      </Button>
    </div>
  );
}

function sourceLabel(source: string) {
  if (source === 'db') return 'از پنل';
  if (source === 'env') return 'از env';
  return 'تنظیم‌نشده';
}

export function MetaIntegrationsPanel({ initial }: { initial: MetaIntegrationAdminDto }) {
  const [status, setStatus] = useState(initial);
  const [appId, setAppId] = useState(status.fields.appId.value ?? '');
  const [appSecret, setAppSecret] = useState('');
  const [tokenOnce, setTokenOnce] = useState<string | null>(null);
  const [overrideRedirect, setOverrideRedirect] = useState('');
  const [pending, setPending] = useState(false);

  const httpsWarning =
    !status.https &&
    'Meta برای Redirect و Webhook فقط HTTPS می‌پذیرد؛ آدرس فعلی HTTP/IP است. بعد از فعال شدن دامنه و HTTPS، APP_URL را در env به‌روز کنید.';

  async function refresh() {
    const response = await fetch('/api/admin/integrations/meta');
    if (!response.ok) return;
    const body = (await response.json()) as MetaIntegrationAdminDto;
    setStatus(body);
    setAppId(body.fields.appId.value ?? '');
  }

  async function save() {
    setPending(true);
    const payload: Record<string, string> = {};
    if (appId.trim()) payload.appId = appId.trim();
    if (appSecret.trim()) payload.appSecret = appSecret.trim();
  if (overrideRedirect.trim()) payload.oauthRedirectUri = overrideRedirect.trim();
    const response = await putWithCsrf('/api/admin/integrations/meta', payload);
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      toast.error(body.error ?? 'ذخیره ناموفق بود');
      return;
    }
    setAppSecret('');
    setOverrideRedirect('');
    toast.success('ذخیره شد');
    const body = (await response.json()) as MetaIntegrationAdminDto;
    setStatus(body);
  }

  async function generateToken() {
    setPending(true);
    const response = await postWithCsrf('/api/admin/integrations/meta/generate-verify-token');
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      toast.error(body.error ?? 'تولید توکن ناموفق بود');
      return;
    }
    const body = (await response.json()) as { tokenOnce?: string; status: MetaIntegrationAdminDto };
    setTokenOnce(body.tokenOnce ?? null);
    setStatus(body.status);
    toast.success('توکن تولید شد — فقط یک‌بار نمایش داده می‌شود.');
  }

  async function testConnection() {
    setPending(true);
    const response = await postWithCsrf('/api/admin/integrations/meta/test');
    setPending(false);
    const body = (await response.json()) as { ok?: boolean; message?: string };
    if (body.ok) toast.success(body.message ?? 'معتبر است');
    else toast.error(body.message ?? 'تست ناموفق');
  }

  async function testWebhook() {
    setPending(true);
    const response = await postWithCsrf('/api/admin/meta/test-webhook-verify');
    setPending(false);
    const body = (await response.json()) as { ok?: boolean };
    if (body.ok) toast.success('تست webhook موفق بود');
    else toast.error('تست webhook ناموفق بود');
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <span className="ms-auto">
        <Badge variant={status.oauthReady ? 'success' : 'neutral'}>
          {status.oauthReady ? 'OAuth آماده' : 'آمادهٔ OAuth نیست'}
        </Badge>
        <Badge className="ms-2" variant="info">
          API: {status.apiMode === 'live' ? 'live' : 'mock'}
        </Badge>
      </span>

      {httpsWarning ? (
        <p className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-warning-foreground">
          {httpsWarning}
        </p>
      ) : null}

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">مقادیر اتصال Meta</h2>
        <p className="mt-1 text-sm text-subtle">فقط سوپرادمین. Secret و verify token هرگز کامل نمایش داده نمی‌شوند.</p>
        <div className="mt-4 flex flex-col gap-4">
          <FormField id="meta-app-id" label="META_APP_ID">
            {(field) => (
              <Input
                {...field}
                dir="ltr"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                placeholder={status.fields.appId.configured ? undefined : 'شناسه عددی اپ'}
              />
            )}
          </FormField>
          <p className="text-xs text-muted">
            منبع فعلی: {sourceLabel(status.fields.appId.source)}
          </p>

          <FormField id="meta-app-secret" label="META_APP_SECRET">
            {(field) => (
              <Input
                {...field}
                type="password"
                autoComplete="off"
                dir="ltr"
                value={appSecret}
                onChange={(e) => setAppSecret(e.target.value)}
                placeholder={
                  status.fields.appSecret.configured
                    ? `تنظیم شده ✓ — ۴ نویسهٔ آخر: ••••${status.fields.appSecret.last4 ?? '????'}`
                    : 'رمز اپ (فقط برای تغییر وارد کنید)'
                }
              />
            )}
          </FormField>
          <p className="text-xs text-muted">منبع: {sourceLabel(status.fields.appSecret.source)}</p>

          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 text-sm text-subtle">
              Verify token:{' '}
              {status.fields.webhookVerifyToken.configured
                ? `تنظیم شده ✓ — ••••${status.fields.webhookVerifyToken.last4 ?? '????'}`
                : 'تنظیم‌نشده'}
              <span className="ms-2 text-muted">({sourceLabel(status.fields.webhookVerifyToken.source)})</span>
            </div>
            <Button type="button" variant="outline" disabled={pending} onClick={() => void generateToken()}>
              تولید توکن امن
            </Button>
          </div>
          {tokenOnce ? (
            <div className="rounded-lg border border-dashed border-primary/40 bg-primary-subtle/30 p-3">
              <p className="text-sm font-medium">مقدار توکن (فقط همین یک‌بار)</p>
              <p className="mt-1 break-all font-mono text-xs" dir="ltr">
                {tokenOnce}
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-2"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(tokenOnce);
                  toast.success('توکن کپی شد');
                }}
              >
                کپی توکن
              </Button>
            </div>
          ) : null}

          <FormField id="meta-redirect" label="META_OAUTH_REDIRECT_URI (پیش‌فرض)">
            {(field) => (
              <Input {...field} dir="ltr" readOnly value={status.oauthRedirectUri} />
            )}
          </FormField>
          <FormField
            id="meta-redirect-override"
            label="Override دستی (اختیاری، HTTPS)"
            description="خالی بگذارید تا فقط مقدار محاسبه‌شده از APP_URL استفاده شود."
          >
            {(field) => (
              <Input
                {...field}
                dir="ltr"
                value={overrideRedirect}
                onChange={(e) => setOverrideRedirect(e.target.value)}
              />
            )}
          </FormField>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" disabled={pending} onClick={() => void save()}>
            ذخیره
          </Button>
          <Button type="button" variant="outline" disabled={pending} onClick={() => void testConnection()}>
            تست اتصال (Graph API)
          </Button>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => void testWebhook()}>
            تست webhook GET
          </Button>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => void refresh()}>
            به‌روزرسانی وضعیت
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">آدرس‌ها برای Meta Developer Console</h2>
        <CopyRow label="Valid OAuth Redirect URI" value={status.urls.oauthRedirect} />
        <CopyRow label="Webhook Callback URL" value={status.urls.webhook} />
        <CopyRow label="Deauthorize Callback URL" value={status.urls.deauthorize} />
        <CopyRow label="Data Deletion Request URL" value={status.urls.dataDeletion} />
      </section>

      <section className="rounded-xl border border-border bg-surface p-4">
        <h2 className="font-semibold">راهنمای گام‌به‌گام (06g)</h2>
        <p className="mt-1 text-xs text-muted">{META_GUIDE_DISCLAIMER}</p>
        <ol className="mt-3 list-decimal space-y-2 ps-5 text-sm">
          {META_GUIDE_STEPS.map((step) => (
            <li key={step.id}>{step.title}</li>
          ))}
        </ol>
        <Link href="/admin/integrations/meta" className="mt-3 inline-flex text-sm text-link">
          باز کردن نسخهٔ کامل راهنما با چک‌لیست
        </Link>
      </section>
    </div>
  );
}