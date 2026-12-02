import { readMetaAdminStatus } from '../../../../src/admin/meta-service';
import { MetaSettingsPanel } from './meta-settings-panel';

export const dynamic = 'force-dynamic';

/** راهنمای گام‌به‌گام Meta (06g). تنظیم مقادیر از `/admin/integrations/meta`. */
export default async function AdminMetaGuidePage() {
  const initial = await readMetaAdminStatus();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-3xl font-bold">راهنمای اتصال Meta</h1>
      <p className="text-sm text-subtle">
        وارد کردن App ID و Secret از{' '}
        <a href="/admin/integrations/meta" className="text-link underline underline-offset-2">
          تنظیمات یکپارچه‌سازی Meta
        </a>{' '}
        انجام می‌شود.
      </p>
      <MetaSettingsPanel initial={initial} />
    </div>
  );
}