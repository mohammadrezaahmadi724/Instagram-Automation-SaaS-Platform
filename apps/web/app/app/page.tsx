import { formatJalali, toPersianDigits } from '@directora/core';
import { getPrisma } from '@directora/db';
import Link from 'next/link';
import { Badge, EmptyState, Icon, PageHeader, StatCard, type StatTrend } from '@directora/ui';
import { dashboardStats } from '../../src/instagram/gateway';
import { listAccounts } from '../../src/instagram/queries';
import { workspaceDashboardAnalytics } from '../../src/panel/dashboard-analytics';
import { buildOnboardingSteps } from '../../src/panel/onboarding-progress';
import { requireProfile } from '../../src/panel/queries';
import { InstagramAccountCard } from './instagram-account-card';
import { DashboardChartsLoader } from './dashboard-charts-loader';
import { OnboardingChecklist } from './onboarding-checklist';
import { DashboardEducationRow } from './dashboard-education-row';

const statusLabel: Record<string, string> = {
  SUCCESS: 'موفق',
  FAILED: 'ناموفق',
  SKIPPED_COOLDOWN: 'رد شده (کول‌داون)',
  SKIPPED_WINDOW: 'رد شده (خارج از پنجره)',
  SKIPPED_PLAN_LIMIT: 'رد شده (سقف پلن)',
  RATE_LIMITED: 'محدودیت نرخ',
};

export default async function DashboardPage() {
  const profile = await requireProfile();
  const dbUrl = process.env.DATABASE_URL;
  const [stats, accounts, analytics, userRow, counts] = await Promise.all([
    dashboardStats(profile.workspace.id),
    listAccounts(profile.workspace.id),
    workspaceDashboardAnalytics(profile.workspace.id),
    dbUrl
      ? getPrisma(dbUrl).user.findUnique({
          where: { id: profile.user.id },
          select: {
            displayName: true,
            email: true,
            emailVerifiedAt: true,
            onboardingDismissedAt: true,
          },
        })
      : null,
    dbUrl
      ? Promise.all([
          getPrisma(dbUrl).automationRule.count({ where: { workspaceId: profile.workspace.id } }),
          getPrisma(dbUrl).automationRule.count({
            where: { workspaceId: profile.workspace.id, status: 'ACTIVE' },
          }),
          getPrisma(dbUrl).automationLog.count({ where: { workspaceId: profile.workspace.id } }),
          getPrisma(dbUrl).instagramAccount.count({
            where: { workspaceId: profile.workspace.id, status: 'ACTIVE' },
          }),
          getPrisma(dbUrl).subscription.count({
            where: {
              workspaceId: profile.workspace.id,
              status: { in: ['ACTIVE', 'PAST_DUE'] },
            },
          }),
        ])
      : [0, 0, 0, 0, 0],
  ]);
  const [ruleCount, activeRuleCount, executionCount, activeIg, paidCount] = counts;
  const onboarding = buildOnboardingSteps({
    displayName: userRow?.displayName ?? profile.user.displayName,
    activeInstagram: activeIg > 0,
    ruleCount,
    activeRuleCount,
    executionCount,
    paidPlan: paidCount > 0,
    emailRecoveryReady: Boolean(userRow?.email && userRow.emailVerifiedAt),
  });
  const account = accounts[0];
  const successTrend: StatTrend | null = analytics.successTrend
    ? {
        direction: analytics.successTrend.direction,
        delta: toPersianDigits(analytics.successTrend.delta),
      }
    : null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 overflow-x-clip">
      <PageHeader
        title={profile.workspace.name}
        description="خلاصهٔ اتصال، اجراها و اشتراک فضای کاری"
      />
      <OnboardingChecklist
        steps={onboarding.steps}
        percent={onboarding.percent}
        complete={onboarding.complete}
        dismissed={Boolean(userRow?.onboardingDismissedAt)}
      />
      <DashboardEducationRow />
      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
        {account ? (
          <InstagramAccountCard account={account} />
        ) : (
          <EmptyState
            kind="instagram"
            title="حسابی وصل نیست"
            description="اتصال رسمی Meta از صفحهٔ اینستاگرام شروع می‌شود."
            action={
              <Link className="inline-flex min-h-11 items-center gap-2 text-link" href="/app/instagram">
                <Icon name="instagram" size={18} flip />
                اتصال حساب
              </Link>
            }
          />
        )}
        <article className="flex flex-col gap-3 rounded-xl border border-border bg-gradient-to-br from-primary/5 via-surface to-surface p-4 shadow-sm ring-1 ring-border/70">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{stats.planName}</h2>
              {stats.subscriptionStatus ? (
                <Badge variant={stats.subscriptionStatus === 'ACTIVE' ? 'success' : 'primary'}>
                  {stats.subscriptionStatus === 'TRIAL' ? 'آزمایشی' : stats.subscriptionStatus}
                </Badge>
              ) : null}
              {stats.planCode ? <Badge variant="neutral">{stats.planCode}</Badge> : null}
            </div>
            <Link className="text-sm text-link" href="/app/billing">
              جزئیات اشتراک
            </Link>
          </div>
          <p className="tabular-nums">
            {toPersianDigits(String(stats.remainingDays))} روز باقی مانده
          </p>
          <div
            className="h-2 overflow-hidden rounded-full bg-surface-sunken"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={stats.progress}
            aria-label="پیشرفت دورهٔ اشتراک"
          >
            <div className="h-full bg-primary" style={{ width: `${stats.progress}%` }} />
          </div>
        </article>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          className="dashboard-stat-sheen"
          label="دستورهای فعال"
          value={toPersianDigits(String(stats.activeRules))}
          icon={<Icon name="automations" size={20} />}
          iconTone="brand"
        />
        <StatCard
          className="dashboard-stat-sheen"
          label="پاسخ موفق ۳۰ روز"
          value={toPersianDigits(String(stats.success30))}
          icon={<Icon name="logs" size={20} />}
          iconTone="success"
          trend={successTrend}
          sparkline={analytics.sparkline}
          sparklineSummary="روند ارسال موفق ۳۰ روز"
        />
        <StatCard
          className="dashboard-stat-sheen"
          label="نرخ موفقیت"
          value={`${toPersianDigits(String(stats.successRate))}٪`}
          icon={<Icon name="chart" size={20} />}
          iconTone="info"
        />
        <StatCard
          className="dashboard-stat-sheen"
          label="کل اجراها"
          value={toPersianDigits(String(executionCount))}
          icon={<Icon name="send" size={20} />}
          iconTone="warning"
        />
      </div>
      <DashboardChartsLoader
        dailySuccess={analytics.dailySuccess}
        rulesByStatus={analytics.rulesByStatus}
        usagePercent={analytics.usagePercent}
        monthSuccessCount={analytics.monthSuccessCount}
        maxExecutions={analytics.maxExecutions}
      />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">آخرین اجراها</h2>
        {stats.recent.length === 0 ? (
          <EmptyState
            kind="logs"
            title="هنوز اجرایی نیست"
            description="بعد از ساخت دستور و رسیدن رویداد، نتیجه اینجا می‌آید."
            action={
              <Link
                className="inline-flex min-h-11 items-center gap-2 text-link"
                href="/app/automations/new"
              >
                <Icon name="automations" size={18} />
                ساخت دستور
              </Link>
            }
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {stats.recent.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm"
              >
                <span>{log.rule?.name ?? 'بدون دستور'}</span>
                <span>{statusLabel[log.status] ?? log.status}</span>
                <span className="tabular-nums">{formatJalali(log.createdAt, 'numeric')}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
