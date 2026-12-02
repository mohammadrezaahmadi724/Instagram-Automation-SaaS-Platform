import { readMetaAdminStatus } from '../../../../src/admin/meta-service';
import { MetaSettingsPanel } from './meta-settings-panel';

export const dynamic = 'force-dynamic';

export default function AdminMetaSettingsPage() {
  return <MetaSettingsPanel initial={readMetaAdminStatus()} />;
}