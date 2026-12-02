'use client';

import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  Input,
  Select,
  SelectItem,
  Switch,
  Textarea,
} from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode, type Dispatch, type SetStateAction } from 'react';
import { MetaLimitsCallout } from './meta-limits-callout';
import { PhonePreview } from './phone-preview';

type AccountOption = { id: string; username: string };

const triggerCards = [
  { id: 'POST_COMMENT', title: 'کامنت پست', hint: 'پست یا ریلز' },
  { id: 'LIVE_COMMENT', title: 'کامنت لایو', hint: 'فقط هنگام پخش' },
  { id: 'DM', title: 'دایرکت', hint: 'پیام ورودی' },
  { id: 'STORY_REPLY', title: 'ریپلای استوری', hint: 'واکنش به استوری' },
] as const;

type TriggerId = (typeof triggerCards)[number]['id'];

type MediaPost = { id: string; caption: string };

const defaultMockPosts: MediaPost[] = [
  { id: 'media-demo', caption: 'پست نمایشی ۱ — mock' },
  { id: 'media-demo-2', caption: 'پست نمایشی ۲ — mock' },
];

export function AutoReplyWizard({
  accounts,
  defaultTrigger,
}: {
  accounts: AccountOption[];
  defaultTrigger?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('پاسخ خودکار');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [triggerType, setTriggerType] = useState<TriggerId>(
    (defaultTrigger as TriggerId) && triggerCards.some((c) => c.id === defaultTrigger)
      ? (defaultTrigger as TriggerId)
      : 'POST_COMMENT',
  );
  const [mediaScope, setMediaScope] = useState<'ALL' | 'SPECIFIC'>('ALL');
  const [mediaId, setMediaId] = useState(defaultMockPosts[0]?.id ?? '');
  const [mediaPosts, setMediaPosts] = useState<MediaPost[]>(defaultMockPosts);
  const [matchType, setMatchType] = useState<'EXACT' | 'CONTAINS' | 'ANY'>('CONTAINS');
  const [keywordInput, setKeywordInput] = useState('');
  const [keywords, setKeywords] = useState<string[]>(['قیمت']);
  const [matchHelpOpen, setMatchHelpOpen] = useState(false);
  const [replyChannel, setReplyChannel] = useState<'dm' | 'comment' | 'both'>('dm');
  const [replyText, setReplyText] = useState('سلام! جزئیات را برایتان می‌فرستیم.');
  const [publicReply, setPublicReply] = useState('');
  const [enablePublicReply, setEnablePublicReply] = useState(false);
  const [buttons, setButtons] = useState<{ title: string; url: string }[]>([]);
  const [buttonOpen, setButtonOpen] = useState(false);
  const [buttonDraft, setButtonDraft] = useState({ title: '', url: '' });
  const [cooldown, setCooldown] = useState('60');
  const [followUpEnabled, setFollowUpEnabled] = useState(false);
  const [followUpHours, setFollowUpHours] = useState('4');
  const [followUpText, setFollowUpText] = useState('یادآوری: اگر سؤالی دارید پاسخ دهید.');

  const username = accounts.find((a) => a.id === accountId)?.username ?? 'directora_demo';

  const inboundPreview = useMemo(() => {
    if (matchType === 'ANY') return 'سلام، سؤال دارم';
    return keywords[0] ? ` ${keywords[0]}` : 'کلمهٔ نمونه';
  }, [keywords, matchType]);

  const outboundPreview = useMemo(() => {
    const items = [replyText].filter(Boolean);
    if (enablePublicReply && publicReply && replyChannel !== 'dm') {
      items.push(`[کامنت] ${publicReply}`);
    }
    return items;
  }, [enablePublicReply, publicReply, replyChannel, replyText]);

  function addKeyword() {
    const value = keywordInput.trim();
    if (!value || keywords.includes(value)) return;
    setKeywords((prev) => [...prev, value]);
    setKeywordInput('');
  }

  function removeKeyword(word: string) {
    setKeywords((prev) => prev.filter((item) => item !== word));
  }

  function addButton() {
    if (!buttonDraft.title.trim() || !buttonDraft.url.trim()) return;
    if (buttons.length >= 3) return;
    setButtons((prev) => [...prev, { title: buttonDraft.title.trim(), url: buttonDraft.url.trim() }]);
    setButtonDraft({ title: '', url: '' });
    setButtonOpen(false);
  }

  async function activate() {
    setError('');
    setSaving(true);
    const sendPrivateReply = replyChannel === 'dm' || replyChannel === 'both';
  const response = await fetch('/api/automations', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name,
        ruleKind: 'AUTO',
        instagramAccountId: accountId,
        triggerType,
        mediaScope,
        mediaId: mediaScope === 'SPECIFIC' ? mediaId : undefined,
        matchType,
        keywords: matchType === 'ANY' ? [] : keywords,
        replyText,
        buttons: buttons.map((b) => ({ type: 'web_url', title: b.title, url: b.url })),
        publicCommentReplyText:
          enablePublicReply && replyChannel !== 'dm' ? publicReply || undefined : undefined,
        sendPrivateReply,
        cooldownSeconds: Number(cooldown) || 0,
        ...(followUpEnabled && followUpText.trim()
          ? {
              ruleConfigJson: {
                followUp: {
                  enabled: true,
                  delaySeconds: Math.min(20, Math.max(1, Number(followUpHours) || 4)) * 3600,
                  text: followUpText.trim(),
                },
              },
            }
          : {}),
      }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    setSaving(false);
    if (!response.ok) {
      setError(body.error ?? 'فعال‌سازی ممکن نشد');
      return;
    }
    router.push('/app/automations?cat=auto');
    router.refresh();
  }

  const canStep2 =
    (matchType === 'ANY' || keywords.length > 0) &&
    (mediaScope !== 'SPECIFIC' || Boolean(mediaId));

  return (
    <div className="flex w-full min-w-0 flex-col gap-6 lg:grid lg:grid-cols-[1fr_300px] lg:items-start">
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex items-center gap-2 text-sm text-muted">
          <Badge variant={step === 1 ? 'primary' : 'neutral'}>۱. شروع دستور</Badge>
          <span aria-hidden="true">→</span>
          <Badge variant={step === 2 ? 'primary' : 'neutral'}>۲. پاسخ‌ها</Badge>
        </div>
        <MetaLimitsCallout compact />

        {step === 1 ? (
          <section className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4">
            <h2 className="text-lg font-semibold">محل دریافت</h2>
            <TriggerGrid>
              {triggerCards.map((card) => (
                <TriggerCard
                  key={card.id}
                  pressed={triggerType === card.id}
                  onClick={() => {
                    setTriggerType(card.id);
                    if (card.id === 'POST_COMMENT') void loadMediaPosts(setMediaPosts, setMediaId);
                  }}
                  title={card.title}
                  hint={card.hint}
                />
              ))}
            </TriggerGrid>

            <label className="flex flex-col gap-2 text-sm">
              نام دستور
              <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="نام دستور" />
            </label>

            <Select label="حساب اینستاگرام" value={accountId} onValueChange={setAccountId}>
              {accounts.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  @{account.username}
                </SelectItem>
              ))}
            </Select>

            {triggerType === 'POST_COMMENT' ? (
              <>
                <Select label="روی کدام پست؟" value={mediaScope} onValueChange={(v) => setMediaScope(v as 'ALL' | 'SPECIFIC')}>
                  <SelectItem value="ALL">همهٔ پست‌ها</SelectItem>
                  <SelectItem value="SPECIFIC">یک پست مشخص</SelectItem>
                </Select>
                {mediaScope === 'SPECIFIC' ? (
                  <Select label="انتخاب پست" value={mediaId} onValueChange={setMediaId}>
                    {mediaPosts.map((post) => (
                      <SelectItem key={post.id} value={post.id}>
                        {post.caption}
                      </SelectItem>
                    ))}
                  </Select>
                ) : null}
              </>
            ) : null}

            <form
              className="flex flex-col gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                addKeyword();
              }}
            >
              <span className="text-sm font-medium">فعال‌کننده (کلمه یا عبارت)</span>
              <div className="flex flex-wrap gap-2">
                {keywords.map((word) => (
                  <Badge key={word} variant="neutral" className="gap-1">
                    {word}
                    <button type="button" className="text-xs" onClick={() => removeKeyword(word)} aria-label={`حذف ${word}`}>
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Input
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  aria-label="کلمهٔ جدید"
                  disabled={matchType === 'ANY'}
                />
                <Button type="submit" variant="outline" disabled={matchType === 'ANY'}>
                  افزودن
                </Button>
                <Button type="button" variant="ghost" onClick={() => setMatchHelpOpen(true)}>
                  نوع تطبیق: {matchType === 'EXACT' ? 'دقیقاً' : matchType === 'CONTAINS' ? 'شامل' : 'هر متنی'}
                </Button>
              </div>
            </form>

            <fieldset className="flex flex-col gap-2">
              <legend className="text-sm font-medium">محل پاسخ</legend>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['dm', 'دایرکت'],
                    ['comment', 'زیر کامنت'],
                    ['both', 'هر دو'],
                  ] as const
                ).map(([value, label]) => (
                  <Button
                    key={value}
                    type="button"
                    variant={replyChannel === value ? 'primary' : 'outline'}
                    onClick={() => setReplyChannel(value)}
                    disabled={triggerType === 'DM' && value === 'comment'}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              {replyChannel !== 'dm' ? (
                <p className="text-xs text-muted">
                  پاسخ عمومی زیر کامنت: یک‌بار تا ۷ روز برای هر کامنت (محدودیت Meta).
                </p>
              ) : null}
            </fieldset>

            <WizardFoot className="justify-between">
              <Button type="button" variant="ghost" onClick={() => router.push('/app/automations')}>
                انصراف
              </Button>
              <Button type="button" disabled={!canStep2} onClick={() => setStep(2)}>
                مرحله بعد
              </Button>
            </WizardFoot>
          </section>
        ) : (
          <section className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4">
            <h2 className="text-lg font-semibold">پاسخ متنی</h2>
            <label className="flex flex-col gap-2 text-sm">
              متن پاسخ
              <Textarea
                value={replyText}
                maxLength={1000}
                onChange={(e) => setReplyText(e.target.value)}
                aria-label="متن پاسخ"
              />
              <span className="text-xs text-muted tabular-nums">{replyText.length}/1000</span>
            </label>

            <MediaTypeStub />

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={() => setButtonOpen(true)} disabled={buttons.length >= 3}>
                + افزودن دکمه ({buttons.length}/۳)
              </Button>
              {buttons.map((b) => (
                <Badge key={b.title} variant="neutral">
                  {b.title}
                </Badge>
              ))}
            </div>

            <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">پاسخ زیر کامنت</span>
                <Switch checked={enablePublicReply} onCheckedChange={setEnablePublicReply} disabled={replyChannel === 'dm'} />
              </div>
              {enablePublicReply && replyChannel !== 'dm' ? (
                <Textarea
                  value={publicReply}
                  onChange={(e) => setPublicReply(e.target.value)}
                  aria-label="پاسخ عمومی زیر کامنت"
                />
              ) : null}
            </div>

            <div className="flex flex-col gap-2 opacity-60">
              <div className="flex items-center justify-between">
                <span className="text-sm">فالو اجباری</span>
                <Switch checked={false} disabled aria-label="فالو اجباری غیرفعال" />
              </div>
              <p className="text-xs text-muted">با سیاست‌های رسمی Meta سازگار نیست و فعال نمی‌شود.</p>
            </div>

            <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">فالوآپ داخل پنجرهٔ ۲۴س</span>
                <Switch checked={followUpEnabled} onCheckedChange={setFollowUpEnabled} aria-label="فالوآپ" />
              </div>
              {followUpEnabled ? (
                <>
                  <label className="flex flex-col gap-1 text-sm">
                    ساعت بعد از پاسخ اول
                    <Input
                      value={followUpHours}
                      onChange={(e) => setFollowUpHours(e.target.value)}
                      inputMode="numeric"
                      aria-label="تأخیر فالوآپ"
                    />
                  </label>
                  <Textarea
                    value={followUpText}
                    onChange={(e) => setFollowUpText(e.target.value)}
                    maxLength={500}
                    aria-label="متن فالوآپ"
                  />
                  <p className="text-xs text-muted">
                    فقط اگر تا پایان پنجرهٔ پیام‌رسانی از زمان اقدام کاربر زمان کافی بماند ارسال می‌شود.
                  </p>
                </>
              ) : null}
            </div>

            <label className="flex flex-col gap-1 text-sm">
              فاصلهٔ ارسال مجدد (ثانیه، برای اجرای بعدی همین فرستنده)
              <Input value={cooldown} onChange={(e) => setCooldown(e.target.value)} inputMode="numeric" />
            </label>

            {error ? <p className="text-sm text-danger">{error}</p> : null}

            <WizardFoot className="justify-between">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                مرحله قبل
              </Button>
              <Button type="button" disabled={!replyText.trim() || saving} onClick={() => void activate()}>
                {saving ? 'در حال ذخیره…' : 'فعال‌سازی دستور'}
              </Button>
            </WizardFoot>
          </section>
        )}
      </div>

      <PhonePreview pageUsername={username} inboundText={inboundPreview} outboundTexts={outboundPreview} />

      <Dialog open={matchHelpOpen} onOpenChange={setMatchHelpOpen}>
        <DialogContent title="نوع تطبیق کلمه" description="مثال برای راهنما">
          <div className="flex flex-col gap-2">
            {(
              [
                ['EXACT', 'دقیقاً برابر', 'فقط وقتی متن دقیقاً با کلمه یکی باشد.'],
                ['CONTAINS', 'شامل کلمه', 'اگر کلمه داخل جمله باشد.'],
                ['ANY', 'هر متنی', 'بدون شرط کلمه؛ هر پیامی تریگر می‌شود.'],
              ] as const
            ).map(([value, label, help]) => (
              <Button
                key={value}
                type="button"
                variant={matchType === value ? 'primary' : 'outline'}
                className="h-auto flex-col items-start gap-1 py-3 text-start"
                onClick={() => {
                  setMatchType(value);
                  setMatchHelpOpen(false);
                }}
              >
                <span className="font-medium">{label}</span>
                <span className="text-xs font-normal text-muted">{help}</span>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={buttonOpen} onOpenChange={setButtonOpen}>
        <DialogContent title="دکمهٔ پاسخ" description="حداکثر ۳ دکمه با لینک https">
          <Input
            placeholder="عنوان (تا ۲۰ کاراکتر)"
            value={buttonDraft.title}
            maxLength={20}
            onChange={(e) => setButtonDraft((d) => ({ ...d, title: e.target.value }))}
          />
          <Input
            placeholder="https://..."
            value={buttonDraft.url}
            onChange={(e) => setButtonDraft((d) => ({ ...d, url: e.target.value }))}
          />
          <Button type="button" onClick={addButton} disabled={!buttonDraft.title || !buttonDraft.url}>
            ذخیره دکمه
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TriggerGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{children}</div>;
}

function TriggerCard({
  pressed,
  onClick,
  title,
  hint,
}: {
  pressed: boolean;
  onClick: () => void;
  title: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-20 flex-col items-start rounded-lg border px-3 py-2 text-start text-sm transition-colors ${
        pressed ? 'border-primary bg-primary-subtle' : 'border-border hover:bg-surface-sunken'
      }`}
    >
      <span className="font-medium">{title}</span>
      <span className="text-xs text-muted">{hint}</span>
    </button>
  );
}

function WizardFoot({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-wrap items-center gap-2 ${className ?? ''}`}>{children}</div>;
}

async function loadMediaPosts(
  setPosts: Dispatch<SetStateAction<MediaPost[]>>,
  setMediaId: Dispatch<SetStateAction<string>>,
) {
  const response = await fetch('/api/instagram/media');
  if (!response.ok) return;
  const body = (await response.json()) as { posts?: MediaPost[] };
  const posts = body.posts ?? defaultMockPosts;
  setPosts(posts);
  if (posts[0]?.id) setMediaId(posts[0].id);
}

function MediaTypeStub() {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {['عکس (۸MB)', 'ویدیو (۲۵MB)', 'ویس (۲۵MB)'].map((label) => (
        <div
          key={label}
          className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted"
          title="در mock فقط پاسخ متنی ارسال می‌شود"
        >
          {label}
          <br />
          <span className="text-[11px]">فعلاً فقط متن در mock</span>
        </div>
      ))}
    </div>
  );
}