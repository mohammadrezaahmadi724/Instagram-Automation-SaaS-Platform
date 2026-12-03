import { readSiteBusiness } from '../../../../src/marketing/site-settings-service';
import { BusinessSettingsPanel } from './business-settings-panel';

export const dynamic = 'force-dynamic';

export default async function AdminBusinessSettingsPage() {
  const business = await readSiteBusiness(process.env.DATABASE_URL);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">اطلاعات کسب‌وکار</h1>
        <p className="text-sm text-muted">منبع واحد تماس و فوتر سایت — هر تغییر در audit ثبت می‌شود.</p>
      </div>
      <BusinessSettingsPanel initial={business} />
    </div>
  );
}