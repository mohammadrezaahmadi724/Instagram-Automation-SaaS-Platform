import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

function uploadRoot() {
  const configured = process.env.SUPPORT_RECEIPT_UPLOAD_DIR?.trim();
  if (configured) return path.resolve(configured);
  return path.join(process.cwd(), '.data', 'support-receipts');
}

function sniffMime(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

export type SavedSupportReceiptImage = {
  storageKey: string;
  absolutePath: string;
  mime: string;
};

export async function saveSupportReceiptImage(
  file: File,
): Promise<{ ok: true; value: SavedSupportReceiptImage } | { ok: false; error: string }> {
  if (!file || typeof file.size !== 'number') return { ok: false, error: 'تصویر رسید لازم است' };
  if (file.size > MAX_BYTES) return { ok: false, error: 'حجم تصویر حداکثر ۵ مگابایت است' };
  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = sniffMime(buffer) ?? (ALLOWED.has(file.type) ? file.type : null);
  if (!mime || !ALLOWED.has(mime)) {
    return { ok: false, error: 'فقط تصاویر JPG، PNG یا WebP مجاز است' };
  }
  const id = randomUUID();
  const ext = ALLOWED.get(mime) ?? '.bin';
  if (ext === '.bin') return { ok: false, error: 'نوع فایل نامعتبر است' };
  const storageKey = `${id}${ext}`;
  const root = uploadRoot();
  await mkdir(root, { recursive: true });
  const absolutePath = path.join(/* turbopackIgnore: true */ root, storageKey);
  await writeFile(absolutePath, buffer);
  const digest = createHash('sha256').update(buffer).digest('hex');
  void digest;
  return { ok: true, value: { storageKey, absolutePath, mime } };
}

export function resolveSupportReceiptImagePath(storageKey: string): string | null {
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(storageKey)) return null;
  return path.join(/* turbopackIgnore: true */ uploadRoot(), storageKey);
}