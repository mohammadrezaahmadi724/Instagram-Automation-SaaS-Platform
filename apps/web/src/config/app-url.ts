/** آدرس عمومی سایت برای لینک‌های ایمیل و metadata — فقط از env خوانده می‌شود. */
export function resolvePublicAppUrl(env: NodeJS.ProcessEnv = process.env): string {
  const raw = env.APP_URL?.trim() || env.NEXT_PUBLIC_APP_URL?.trim() || 'http://127.0.0.1:3000';
  return raw.replace(/\/$/, '');
}