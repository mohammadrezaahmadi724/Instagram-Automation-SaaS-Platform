'use client';

import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { Badge, Button, Card, Input, Switch, Textarea } from '@directora/ui';
import { fetchCsrfToken } from '../../../../src/auth/client-auth';

type ParamMap = Record<string, { param: string; type: 'string' | 'number' }>;

type Binding = {
  id: string;
  providerId: string;
  eventKey: string;
  providerTemplateId: string;
  paramMap: ParamMap | unknown;
  isEnabled: boolean;
  lastTestAt?: string | null;
  lastTestOk?: boolean | null;
};

function asParamMap(value: unknown): ParamMap | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const out: ParamMap = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const row = entry as Record<string, unknown>;
    if (typeof row.param !== 'string') continue;
    out[key] = { param: row.param, type: row.type === 'number' ? 'number' : 'string' };
  }
  return out;
}

type Catalog = {
  events: Array<{
    key: string;
    audience: string;
    category: string;
    wired: boolean;
    unwiredLabel?: string;
    sampleText: string;
    sampleTextSmsIr: string;
    vars: Array<{ name: string; maxLen: number }>;
    smsEnabled: boolean;
    smsAlwaysOn?: boolean;
  }>;
  providers: Array<{ id: string; label: string; adapter: string }>;
  bindings: Binding[];
  servicePaused: boolean;
  lowBalanceThreshold: number | null;
};

function defaultParamType(adapter: string, varName: string): 'string' | 'number' {
  if (adapter === 'ippanel' && varName === 'code') return 'number';
  return 'string';
}

function defaultParamName(adapter: string, varName: string): string {
  if (adapter === 'smsir' && varName === 'code') return 'Code';
  return varName;
}

function buildDefaultParamMap(
  adapter: string,
  vars: Array<{ name: string; maxLen: number }>,
  existing?: ParamMap,
): ParamMap {
  const out: ParamMap = {};
  for (const v of vars) {
    const prev = existing?.[v.name];
    out[v.name] = {
      param: prev?.param?.trim() || defaultParamName(adapter, v.name),
      type: prev?.type ?? defaultParamType(adapter, v.name),
    };
  }
  return out;
}

export function SmsTemplatesPanel({ initial }: { initial: Catalog }) {
  const [catalog, setCatalog] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [testPhone, setTestPhone] = useState('');
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  const [drafts, setDrafts] = useState<Record<string, {
    templateId: string;
    paramMap: ParamMap;
    isEnabled: boolean;
  }>>(() => {
    const map: Record<string, { templateId: string; paramMap: ParamMap; isEnabled: boolean }> = {};
    for (const event of initial.events) {
      for (const provider of initial.providers) {
        const key = `${event.key}::${provider.id}`;
        const binding = initial.bindings.find(
          (row) => row.eventKey === event.key && row.providerId === provider.id,
        );
        map[key] = {
          templateId: binding?.providerTemplateId ?? '',
          paramMap: buildDefaultParamMap(
            provider.adapter,
            event.vars,
            asParamMap(binding?.paramMap),
          ),
          isEnabled: binding?.isEnabled ?? false,
        };
      }
    }
    return map;
  });

  const refresh = useCallback(async () => {
    const response = await fetch('/api/admin/sms/templates');
    if (!response.ok) return;
    const data = (await response.json()) as Catalog;
    setCatalog(data);
  }, []);

  async function toggleEvent(eventKey: string, smsEnabled: boolean) {
    setMessage(null);
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/admin/sms/templates', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ action: 'toggle', eventKey, smsEnabled }),
    });
    const json = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setMessage(json?.error ?? 'ذخیره ناموفق بود');
      return;
    }
    await refresh();
  }

  async function saveSettings() {
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/admin/sms/templates', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({
        action: 'settings',
        servicePaused: catalog.servicePaused,
        lowBalanceThreshold: catalog.lowBalanceThreshold,
      }),
    });
    if (response.ok) setMessage('تنظیمات ذخیره شد');
  }

  function updateDraft(
    eventKey: string,
    providerId: string,
    patch: Partial<{ templateId: string; paramMap: ParamMap; isEnabled: boolean }>,
  ) {
    const key = `${eventKey}::${providerId}`;
    setDrafts((prev) => {
      const current = prev[key];
      if (!current) return prev;
      return {
        ...prev,
        [key]: {
          templateId: patch.templateId ?? current.templateId,
          paramMap: patch.paramMap ?? current.paramMap,
          isEnabled: patch.isEnabled ?? current.isEnabled,
        },
      };
    });
  }

  function updateParam(
    eventKey: string,
    providerId: string,
    varName: string,
    field: 'param' | 'type',
    value: string,
  ) {
    const key = `${eventKey}::${providerId}`;
    setDrafts((prev) => {
      const row = prev[key];
      if (!row) return prev;
      const nextMap = { ...row.paramMap };
      const base = nextMap[varName] ?? { param: varName, type: 'string' as const };
      nextMap[varName] =
        field === 'param'
          ? { param: value, type: base.type }
          : { param: base.param, type: value === 'number' ? 'number' : 'string' };
      return { ...prev, [key]: { ...row, paramMap: nextMap } };
    });
  }

  async function saveBinding(eventKey: string, providerId: string, adapter: string) {
    const key = `${eventKey}::${providerId}`;
    const draft = drafts[key];
    if (!draft) return;
    setPendingKey(key);
    setMessage(null);
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/admin/sms/templates', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({
        providerId,
        eventKey,
        providerTemplateId: draft.templateId.trim(),
        paramMap: draft.paramMap,
        isEnabled: draft.isEnabled,
      }),
    });
    setPendingKey(null);
    const json = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setMessage(json?.error ?? 'ذخیره قالب ناموفق بود');
      return;
    }
    setMessage('نگاشت قالب ذخیره شد');
    await refresh();
    void adapter;
  }

  async function testBinding(eventKey: string, providerId: string) {
    if (!testPhone.trim()) {
      setMessage('شماره آزمایشی را وارد کنید');
      return;
    }
    setPendingKey(`${eventKey}::${providerId}::test`);
    setMessage(null);
    const csrf = await fetchCsrfToken();
    const response = await fetch('/api/admin/sms/templates/test', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ providerId, eventKey, phoneE164: testPhone.trim() }),
    });
    setPendingKey(null);
    const json = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setMessage(json?.error ?? 'تست ارسال ناموفق بود');
      return;
    }
    setMessage('پیام آزمایشی در صف قرار گرفت؛ کد OTP در UI نمایش داده نمی‌شود.');
  }

  const quotaKeys = useMemo(
    () => new Set(['usage.quota_warning', 'usage.quota_reached']),
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-4">
        <h2 className="text-lg font-semibold">تنظیمات کلی پیامک خدماتی</h2>
        <p className="text-sm text-muted">توقف خدماتی OTP را متوقف نمی‌کند.</p>
        <div className="mt-4 flex flex-col gap-3">
          <label className="flex items-center justify-between gap-4">
            <span>توقف پیامک خدماتی (به‌جز OTP)</span>
            <Switch
              checked={catalog.servicePaused}
              onCheckedChange={(checked) => setCatalog((c) => ({ ...c, servicePaused: checked }))}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>آستانه اعتبار کم (ریال)</span>
            <Input
              type="number"
              value={catalog.lowBalanceThreshold ?? ''}
              onChange={(e) =>
                setCatalog((c) => ({
                  ...c,
                  lowBalanceThreshold: e.target.value ? Number(e.target.value) : null,
                }))
              }
            />
          </label>
          <Button type="button" onClick={() => void saveSettings()}>
            ذخیره تنظیمات
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="text-lg font-semibold">کد پترن / قالب هر رویداد</h2>
        <p className="mt-1 text-sm text-muted">
          برای هر رویداد و هر درگاه فعال، کد پترن تأییدشده در پنل سرویس‌دهنده و نام پارامترهای متغیر را ثبت کنید.
          متن پترن فقط در پنل فراز / SMS.ir تعریف می‌شود.
        </p>
        <FormFieldLike label="شماره آزمایشی (E.164)" className="mt-4 max-w-md">
          <Input value={testPhone} onChange={(e) => setTestPhone(e.target.value)} dir="ltr" />
        </FormFieldLike>
        {catalog.providers.length === 0 ? (
          <p className="mt-4 text-sm text-muted">درگاه فعالی برای نگاشت قالب وجود ندارد.</p>
        ) : (
          <div className="mt-6 flex flex-col gap-8">
            {catalog.events.map((event) => (
              <section key={event.key} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm" dir="ltr">
                    {event.key}
                  </span>
                  {event.wired ? (
                    <Badge variant="success">متصل</Badge>
                  ) : (
                    <Badge variant="warning">غیرمتصل؛ ارسال نمی‌شود</Badge>
                  )}
                  {quotaKeys.has(event.key) ? (
                    <span className="text-xs text-warning">
                      تا تأیید پترن در فراز، isEnabled را روشن نکنید.
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted">گیرنده: {event.audience}</p>
                <div className="mt-4 flex flex-col gap-4">
                  {catalog.providers.map((provider) => {
                    const draftKey = `${event.key}::${provider.id}`;
                    const draft = drafts[draftKey];
                    if (!draft) return null;
                    const saving = pendingKey === draftKey;
                    const testing = pendingKey === `${event.key}::${provider.id}::test`;
                    return (
                      <div key={provider.id} className="rounded-md border border-border bg-surface p-3">
                        <p className="font-medium">
                          {provider.label} <span className="text-xs text-muted">({provider.adapter})</span>
                        </p>
                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                          <label className="flex flex-col gap-1 text-sm">
                            <span>کد پترن / شناسه قالب</span>
                            <Input
                              dir="ltr"
                              value={draft.templateId}
                              onChange={(e) =>
                                updateDraft(event.key, provider.id, { templateId: e.target.value })
                              }
                            />
                          </label>
                          <label className="flex items-center justify-between gap-3 text-sm">
                            <span>فعال (isEnabled)</span>
                            <Switch
                              checked={draft.isEnabled}
                              onCheckedChange={(checked) =>
                                updateDraft(event.key, provider.id, { isEnabled: checked })
                              }
                            />
                          </label>
                        </div>
                        <div className="mt-3 overflow-x-auto">
                          <table className="w-full min-w-[480px] text-xs">
                            <thead>
                              <tr className="border-b border-border text-start">
                                <th className="p-1">متغیر</th>
                                <th className="p-1">نام در پترن</th>
                                <th className="p-1">نوع</th>
                              </tr>
                            </thead>
                            <tbody>
                              {event.vars.map((v) => (
                                <tr key={v.name} className="border-b border-border">
                                  <td className="p-1 font-mono" dir="ltr">
                                    {v.name}
                                  </td>
                                  <td className="p-1">
                                    <Input
                                      dir="ltr"
                                      className="h-8 text-xs"
                                      value={draft.paramMap[v.name]?.param ?? v.name}
                                      onChange={(e) =>
                                        updateParam(event.key, provider.id, v.name, 'param', e.target.value)
                                      }
                                    />
                                  </td>
                                  <td className="p-1">
                                    <select
                                      className="h-8 w-full rounded border border-border bg-surface px-1"
                                      value={draft.paramMap[v.name]?.type ?? 'string'}
                                      onChange={(e) =>
                                        updateParam(event.key, provider.id, v.name, 'type', e.target.value)
                                      }
                                    >
                                      <option value="string">string</option>
                                      <option value="number">number</option>
                                    </select>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            type="button"
                            loading={saving}
                            onClick={() => void saveBinding(event.key, provider.id, provider.adapter)}
                          >
                            ذخیره نگاشت
                          </Button>
                          {event.wired ? (
                            <Button
                              type="button"
                              variant="secondary"
                              loading={testing}
                              onClick={() => void testBinding(event.key, provider.id)}
                            >
                              تست ارسال
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </Card>

      {message ? <p className="text-sm text-muted">{message}</p> : null}

      <Button
        type="button"
        variant="outline"
        onClick={() => void refresh()}
      >
        بارگذاری مجدد از سرور
      </Button>

      <hr className="border-border" />

      <input type="hidden" aria-hidden value="toggle-table" />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-sm">
          <thead>
            <tr className="border-b border-border text-start">
              <th className="p-2">رویداد</th>
              <th className="p-2">گیرنده</th>
              <th className="p-2">متن نمونه</th>
              <th className="p-2">وضعیت</th>
              <th className="p-2">پیامک</th>
            </tr>
          </thead>
          <tbody>
            {catalog.events.map((event) => (
              <tr key={event.key} className="border-b border-border align-top">
                <td className="p-2 font-mono text-xs">
                  <bdi>{event.key}</bdi>
                </td>
                <td className="p-2">{event.audience}</td>
                <td className="p-2">
                  <Textarea readOnly value={event.sampleText} rows={3} className="font-mono text-xs" />
                  <p className="mt-1 text-xs text-muted">SMS.ir: {event.sampleTextSmsIr}</p>
                </td>
                <td className="p-2">
                  {event.wired ? (
                    <Badge variant="success">متصل</Badge>
                  ) : (
                    <Badge variant="warning">{event.unwiredLabel ?? 'غیرمتصل'}</Badge>
                  )}
                </td>
                <td className="p-2">
                  <Switch
                    checked={event.smsEnabled}
                    disabled={Boolean(event.smsAlwaysOn)}
                    onCheckedChange={(checked) => void toggleEvent(event.key, checked)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">
        نگاشت کد پترن هر درگاه در فرم بالا انجام می‌شود؛ برای هر رویداد و درگاه فعال یک ردیف جداگانه ذخیره
        می‌شود.
      </p>
    </div>
  );
}

function FormFieldLike({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`flex flex-col gap-1 text-sm ${className ?? ''}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}