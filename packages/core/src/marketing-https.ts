export function marketingHttpsReady(appUrl: string | undefined) {
  const value = appUrl?.trim();
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.includes('.');
  } catch {
    return false;
  }
}