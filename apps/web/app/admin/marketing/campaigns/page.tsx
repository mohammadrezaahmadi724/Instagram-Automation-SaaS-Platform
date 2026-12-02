import { getPrisma } from '@directora/db';
import { createSegment, listCampaigns, listSegments } from '../../../../src/admin/marketing-service';
import { MarketingCampaignsPanel } from './marketing-campaigns-panel';

export const dynamic = 'force-dynamic';

export default async function AdminMarketingCampaignsPage() {
  let segments = (await listSegments()) ?? [];
  if (segments.length === 0 && process.env.DATABASE_URL) {
    const db = getPrisma(process.env.DATABASE_URL);
    const bootstrapUser =
      (await db.user.findFirst({ where: { isSuperAdmin: true } })) ??
      (await db.user.findFirst({ orderBy: { createdAt: 'asc' } }));
    if (bootstrapUser) {
      await createSegment(bootstrapUser.id, {
        name: 'رضایت ایمیل MARKETING',
        rules: {
          op: 'and',
          filters: [
            { type: 'marketingConsent', channel: 'EMAIL', purpose: 'MARKETING' },
            { type: 'emailVerified', required: true },
          ],
        },
      });
      segments = (await listSegments()) ?? [];
    }
  }
  const campaigns = (await listCampaigns()) ?? [];
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">کمپین‌های بازاریابی</h1>
      <p className="text-sm text-muted">
        پیامک تبلیغاتی فقط ۰۹:۰۰ تا ۲۱:۰۰ تهران مجاز است. زمان‌بندی بازاریابی در production به APP_URL با HTTPS نیاز دارد.
      </p>
      {segments.length === 0 ? (
        <p className="text-sm text-warning">هنوز سگمنتی نیست؛ از API یا seed یک سگمنت با فیلتر رضایت MARKETING بسازید.</p>
      ) : null}
      <MarketingCampaignsPanel
        campaigns={campaigns.map((row) => ({
          ...row,
          testSentAt: row.testSentAt?.toISOString() ?? null,
        }))}
        segments={segments.map((row) => ({ id: row.id, name: row.name }))}
      />
    </div>
  );
}