import { readTrustBadges } from '../../../../src/marketing/site-settings-service';
import { TrustBadgesPanel } from './trust-badges-panel';

export const dynamic = 'force-dynamic';

export default async function AdminTrustBadgesPage() {
  const badges = await readTrustBadges(process.env.DATABASE_URL);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">نمادهای اعتماد</h1>
        <p className="text-sm text-muted">فقط دامنهٔ trustseal.enamad.ir — sanitize سمت سرور هنگام ذخیره و نمایش.</p>
      </div>
      <TrustBadgesPanel initial={badges} />
    </div>
  );
}