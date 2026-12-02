import { readMetaIntegrationAdminDto } from '../../../../src/integrations/meta-integration-service';
import { MetaIntegrationsPanel } from './meta-integrations-panel';

export const dynamic = 'force-dynamic';

export default async function AdminMetaIntegrationsPage() {
  const initial = await readMetaIntegrationAdminDto();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-3xl font-bold">اتصال Meta</h1>
      <MetaIntegrationsPanel initial={initial} />
    </div>
  );
}