import Link from 'next/link';
import { adminListFeatureLandings } from '../../../../src/blog/service';
import { FeatureLandingsPanel } from './feature-landings-panel';

export default async function AdminFeaturesPage() {
  const features = await adminListFeatureLandings();
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <h1 className="text-2xl font-bold">لندینگ قابلیت‌ها</h1>
      <p className="text-sm text-muted">
        مسیر عمومی: <code dir="ltr">/features/[slug]</code>
      </p>
      <FeatureLandingsPanel initial={features} />
      <Link href="/admin/site/blog" className="text-sm text-link">
        وبلاگ سایت
      </Link>
    </div>
  );
}