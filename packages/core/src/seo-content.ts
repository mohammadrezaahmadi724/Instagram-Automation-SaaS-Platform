const SLUG_PATTERN = /^[a-z0-9\u0600-\u06FF]+(?:-[a-z0-9\u0600-\u06FF]+)*$/i;

export function normalizeContentSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\w\u0600-\u06FF-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isValidContentSlug(slug: string): boolean {
  return slug.length >= 2 && slug.length <= 120 && SLUG_PATTERN.test(slug);
}

export function validateMetaTitle(title: string | null | undefined): string | null {
  const value = title?.trim() ?? '';
  if (!value) return null;
  if (value.length > 60) return 'عنوان متا حداکثر ۶۰ نویسه است';
  return null;
}

export function validateMetaDescription(desc: string | null | undefined): string | null {
  const value = desc?.trim() ?? '';
  if (!value) return null;
  if (value.length < 140 || value.length > 155) {
    return 'توضیح متا باید بین ۱۴۰ تا ۱۵۵ نویسه باشد';
  }
  return null;
}

export function parseTagsInput(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 16);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[,،]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 16);
  }
  return [];
}