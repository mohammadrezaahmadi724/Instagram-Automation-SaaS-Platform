export function userAgentLabel(userAgent: string | null | undefined): string {
  const raw = userAgent?.trim() ?? '';
  if (!raw) return 'دستگاه ناشناس';
  const lower = raw.toLowerCase();
  if (lower.includes('iphone') || lower.includes('ipad')) return 'آیفون یا آیپد';
  if (lower.includes('android')) return 'اندروید';
  if (lower.includes('windows')) return 'ویندوز';
  if (lower.includes('mac os') || lower.includes('macintosh')) return 'مک';
  if (lower.includes('linux')) return 'لینوکس';
  if (lower.includes('firefox')) return 'فایرفاکس';
  if (lower.includes('chrome') || lower.includes('chromium')) return 'کروم یا مرورگر کرومیوم';
  if (lower.includes('safari')) return 'سافاری';
  return 'مرورگر';
}