'use client';

import { Button, Input, Textarea, Select, SelectItem, toast } from '@directora/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MetaLimitsCallout } from './meta-limits-callout';

type AccountOption = { id: string; username: string };
type Kind = 'form' | 'showcase' | 'payment';

const titles: Record<Kind, string> = {
  form: 'فرم‌ساز (دایرکت)',
  showcase: 'ویترین‌ساز',
  payment: 'دستور پرداخت',
};

export function SimpleKindWizard({
  kind,
  accounts,
}: {
  kind: Kind;
  accounts: AccountOption[];
}) {
  const router = useRouter();
  const [name, setName] = useState(titles[kind]);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [keyword, setKeyword] = useState(kind === 'payment' ? 'پرداخت' : 'فرم');
  const [replyText, setReplyText] = useState('لطفاً مراحل زیر را دنبال کنید.');
  const [formStep, setFormStep] = useState('نام شما چیست؟');
  const [showTitle, setShowTitle] = useState('محصول نمونه');
  const [showSubtitle, setShowSubtitle] = useState('توضیح کوتاه');
  const [imageUrl, setImageUrl] = useState('https://example.com/product.jpg');
  const [buttonTitle, setButtonTitle] = useState('مشاهده');
  const [buttonUrl, setButtonUrl] = useState('https://example.com');
  const [paymentNote, setPaymentNote] = useState('پس از واریز، رسید را بفرستید.');
  const [saving, setSaving] = useState(false);

  const ruleKind = kind === 'form' ? 'FORM' : kind === 'showcase' ? 'SHOWCASE' : 'PAYMENT';

  const ruleConfigJson =
    kind === 'form'
      ? { steps: [{ prompt: formStep, quickReplies: ['ادامه'] }] }
      : kind === 'showcase'
        ? {
            generic: {
              title: showTitle,
              subtitle: showSubtitle,
              imageUrl,
              buttons: [{ title: buttonTitle, url: buttonUrl }],
            },
          }
        : { payment: { note: paymentNote, mockCard: '****-****-****-1234' } };

  async function save() {
    setSaving(true);
    const response = await fetch('/api/automations', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name,
        ruleKind,
        instagramAccountId: accountId,
        triggerType: 'DM',
        mediaScope: 'ALL',
        matchType: 'CONTAINS',
        keywords: [keyword],
        replyText,
        buttons: [],
        sendPrivateReply: true,
        cooldownSeconds: 30,
        ruleConfigJson,
      }),
    });
    setSaving(false);
    if (!response.ok) {
      toast.error('ذخیره دستور ممکن نشد');
      return;
    }
    toast.success('دستور ذخیره شد');
    router.push(`/app/automations?cat=${kind}`);
    router.refresh();
  }

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <MetaLimitsCallout />
      <p className="text-sm text-muted">
        پیکربندی در <code className="text-xs">ruleConfigJson</code> ذخیره می‌شود؛ ارسال واقعی طبق محدودیت‌های Meta و
        worker.
      </p>
      <Input aria-label="نام دستور" value={name} onChange={(e) => setName(e.target.value)} placeholder="نام دستور" />
      <Select label="حساب اینستاگرام" value={accountId} onValueChange={setAccountId}>
        {accounts.map((account) => (
          <SelectItem key={account.id} value={account.id}>
            @{account.username}
          </SelectItem>
        ))}
      </Select>
      <Input aria-label="کلیدواژه" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="کلیدواژه" />
      <Textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="متن پاسخ اولیه" />
      {kind === 'form' ? (
        <Input value={formStep} onChange={(e) => setFormStep(e.target.value)} placeholder="سؤال مرحله اول" />
      ) : null}
      {kind === 'showcase' ? (
        <>
          <Input value={showTitle} onChange={(e) => setShowTitle(e.target.value)} placeholder="عنوان ویترین" />
          <Input value={showSubtitle} onChange={(e) => setShowSubtitle(e.target.value)} placeholder="زیرعنوان" />
          <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="آدرس تصویر (https)" />
          <Input value={buttonTitle} onChange={(e) => setButtonTitle(e.target.value)} placeholder="عنوان دکمه" />
          <Input value={buttonUrl} onChange={(e) => setButtonUrl(e.target.value)} placeholder="لینک دکمه (https)" />
        </>
      ) : null}
      {kind === 'payment' ? (
        <Textarea value={paymentNote} onChange={(e) => setPaymentNote(e.target.value)} placeholder="راهنمای پرداخت" />
      ) : null}
      <Button type="button" disabled={saving} onClick={() => void save()}>
        ذخیره دستور
      </Button>
    </div>
  );
}