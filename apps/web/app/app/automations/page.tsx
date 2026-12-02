import { toPersianDigits } from '@directora/core';
import { Badge, EmptyState } from '@directora/ui';
import Link from 'next/link';
import { Suspense } from 'react';
import { roleAtLeast } from '../../../src/auth/roles';
import { listRules } from '../../../src/instagram/queries';
import { requireProfile } from '../../../src/panel/queries';
import { AutomationTabs } from './automation-tabs';
import { RuleActions } from './rule-actions';

const triggers: Record<string, string> = {
  POST_COMMENT: 'کامنت',
  LIVE_COMMENT: 'لایو',
  DM: 'دایرکت',
  STORY_REPLY: 'استوری',
};

const catToKind: Record<string, string> = {
  auto: 'AUTO',
  form: 'FORM',
  showcase: 'SHOWCASE',
  faq: 'FAQ',
  payment: 'PAYMENT',
};

export default async function AutomationsPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const profile = await requireProfile();
  const { cat } = await searchParams;
  const rules = await listRules(profile.workspace.id);
  const canEdit = roleAtLeast(profile.workspace.role, 'AGENT');
  const canDelete = roleAtLeast(profile.workspace.role, 'ADMIN');

  const counts: Record<string, number> = {
    all: rules.length,
    auto: rules.filter((r) => r.ruleKind === 'AUTO').length,
    form: rules.filter((r) => r.ruleKind === 'FORM').length,
    showcase: rules.filter((r) => r.ruleKind === 'SHOWCASE').length,
    faq: rules.filter((r) => r.ruleKind === 'FAQ').length,
    payment: rules.filter((r) => r.ruleKind === 'PAYMENT').length,
  };

  const kind = cat ? catToKind[cat] : undefined;
  const filtered = kind ? rules.filter((rule) => rule.ruleKind === kind) : rules;

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">دستورها</h1>
        {canEdit ? (
          <Link
            href="/app/automations/new?kind=auto"
            className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-foreground"
            data-testid="create-automation-cta"
          >
            + ایجاد دستور
          </Link>
        ) : null}
      </div>

      <Suspense fallback={null}>
        <AutomationTabs counts={counts} />
      </Suspense>

      {filtered.length === 0 ? (
        <EmptyState
          kind="first-use"
          title="هنوز دستوری نیست"
          description="با «ایجاد سریع» یا ویزارد پاسخ خودکار، اولین دستور را بسازید."
        />
      ) : (
        <ul className="grid gap-4">
          {filtered.map((rule) => (
            <li
              key={rule.id}
              className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold">{rule.name}</h2>
                  <p className="text-sm text-subtle">
                    <bdi dir="ltr">@{rule.instagramAccount.username}</bdi>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="primary">{rule.ruleKind}</Badge>
                  <Badge>{triggers[rule.triggerType] ?? rule.triggerType}</Badge>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {rule.keywords.map((keyword) => (
                  <Badge key={keyword} variant="neutral">
                    {keyword}
                  </Badge>
                ))}
                <span className="text-sm text-muted tabular-nums">
                  {toPersianDigits(String(rule.executionCount))} اجرا
                </span>
              </div>
              <p className="truncate text-sm text-muted">{rule.replyText ?? ''}</p>
              {canEdit ? (
                <RuleActions id={rule.id} active={rule.status === 'ACTIVE'} canDelete={canDelete} />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}