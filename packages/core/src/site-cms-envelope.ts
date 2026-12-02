/** draft/published برای تنظیمات SystemSetting (site.home, site.header). */
export type SiteCmsEnvelope<T> = {
  draft?: T | null;
  published?: T | null;
};

export function unwrapLegacyCmsDocument<T>(
  value: unknown,
  parse: (inner: unknown) => T | null,
): SiteCmsEnvelope<T> {
  if (!value || typeof value !== 'object') return { published: null, draft: null };
  const record = value as Record<string, unknown>;
  if ('published' in record || 'draft' in record) {
    return {
      published: parse(record.published),
      draft: parse(record.draft),
    };
  }
  const legacy = parse(value);
  return { published: legacy, draft: legacy };
}

export function pickCmsForRender<T>(
  envelope: SiteCmsEnvelope<T>,
  options: { previewDraft: boolean },
): T | null {
  if (options.previewDraft && envelope.draft) return envelope.draft;
  return envelope.published ?? envelope.draft ?? null;
}