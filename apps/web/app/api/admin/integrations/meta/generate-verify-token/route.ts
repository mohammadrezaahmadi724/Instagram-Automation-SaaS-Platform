import { guardAdmin } from '../../../../../../src/admin/http';
import {
  generateMetaWebhookVerifyToken,
  readMetaIntegrationAdminDto,
} from '../../../../../../src/integrations/meta-integration-service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const guard = await guardAdmin(request, { csrf: true });
  if ('response' in guard) return guard.response;
  const generated = await generateMetaWebhookVerifyToken(guard.userId);
  if (!generated.ok) {
    return Response.json({ error: generated.error }, { status: generated.status });
  }
  const status = await readMetaIntegrationAdminDto();
  return Response.json({
    tokenOnce: generated.tokenOnce,
    status,
  });
}