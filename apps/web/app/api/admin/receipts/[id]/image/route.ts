import { readFile } from 'node:fs/promises';
import { getPrisma } from '@directora/db';
import { guardAdmin } from '../../../../../../src/admin/http';
import { jsonError } from '../../../../../../src/auth/http';
import { resolveSupportReceiptImagePath } from '../../../../../../src/support/receipt-upload';

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await guardAdmin(request);
  if ('response' in guard) return guard.response;
  const { id } = await context.params;
  const url = process.env.DATABASE_URL;
  if (!url) return jsonError('داده در دسترس نیست', 500);
  const client = getPrisma(url);
  const receipt = await client.paymentReceipt.findUnique({ where: { id } });
  if (!receipt?.receiptImageUrl) return jsonError('تصویر یافت نشد', 404);
  const path = resolveSupportReceiptImagePath(receipt.receiptImageUrl);
  if (!path) return jsonError('تصویر یافت نشد', 404);
  let bytes: Buffer;
  try {
    bytes = await readFile(path);
  } catch {
    return jsonError('تصویر یافت نشد', 404);
  }
  const ext = receipt.receiptImageUrl.slice(receipt.receiptImageUrl.lastIndexOf('.')).toLowerCase();
  const contentType = MIME[ext] ?? 'application/octet-stream';
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'content-type': contentType,
      'cache-control': 'private, no-store',
    },
  });
}