import { jsonError, readCookie } from '../../../src/auth/http';
import { currentProfile } from '../../../src/auth/service';
import { getPrisma } from '@directora/db';

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 503);
  const status = new URL(request.url).searchParams.get('status') ?? 'ALL';
  const client = getPrisma(url);
  const orders = await client.paymentReceipt.findMany({
    where: {
      workspaceId: profile.data.workspace.id,
      ...(status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED' ? { status } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { plan: true },
  });
  return Response.json({
    orders: orders.map((row) => ({
      id: row.id,
      planName: row.plan?.nameFa ?? (row.kind === 'SUPPORT' ? 'حمایت' : '—'),
      amountRial: row.amountRial.toString(),
      referenceCode: row.referenceCode,
      status: row.status,
      promoCode: row.promoCode,
      prorateCreditRial: row.prorateCreditRial.toString(),
      createdAt: row.createdAt.toISOString(),
      reviewNote: row.reviewNote,
    })),
  });
}