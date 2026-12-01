import { getPrisma } from '@directora/db';
import { guardAdmin } from '../../../../src/admin/http';
import { jsonError } from '../../../../src/auth/http';

export async function GET(request: Request) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const page = Math.max(1, Number(new URL(request.url).searchParams.get('page') ?? '1'));
  const take = 30;
  const db = getPrisma(url);
  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * take,
      take,
      include: { actor: { select: { id: true, displayName: true, email: true, phoneE164: true } } },
    }),
    db.auditLog.count(),
  ]);
  return Response.json({
    items: rows.map((row) => ({
      id: row.id,
      action: row.action,
      targetType: row.targetType,
      targetId: row.targetId,
      metaJson: row.metaJson,
      createdAt: row.createdAt.toISOString(),
      actor: row.actor
        ? { id: row.actor.id, label: row.actor.displayName ?? row.actor.email ?? row.actor.phoneE164 }
        : null,
    })),
    page,
    total,
  });
}