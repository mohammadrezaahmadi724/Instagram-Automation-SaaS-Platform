export type SegmentRules = {
  op: 'and';
  filters: Array<
    | { type: 'marketingConsent'; channel: 'EMAIL' | 'SMS'; purpose?: 'ONBOARDING' | 'MARKETING' }
    | { type: 'planCode'; codes: string[] }
    | { type: 'trialState'; state: 'in_trial' | 'paid_active' | 'expired' }
    | { type: 'emailVerified'; required?: boolean }
  >;
};

export function parseSegmentRules(raw: unknown): SegmentRules | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Partial<SegmentRules>;
  if (value.op !== 'and' || !Array.isArray(value.filters) || value.filters.length < 1) return null;
  for (const filter of value.filters) {
    if (!filter || typeof filter !== 'object' || !('type' in filter)) return null;
    if (filter.type === 'marketingConsent') {
      if (filter.channel !== 'EMAIL' && filter.channel !== 'SMS') return null;
    } else if (filter.type === 'planCode') {
      if (!Array.isArray(filter.codes) || filter.codes.length < 1) return null;
    } else if (filter.type === 'trialState') {
      if (!['in_trial', 'paid_active', 'expired'].includes(filter.state)) return null;
    } else if (filter.type === 'emailVerified') {
      continue;
    } else {
      return null;
    }
  }
  return value as SegmentRules;
}