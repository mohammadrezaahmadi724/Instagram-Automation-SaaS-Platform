import { format, parse } from 'date-fns-jalali';
import { faIR } from 'date-fns-jalali/locale';
import { normalizeDigits, toPersianDigits } from './digits.js';

export type JalaliStyle = 'long' | 'numeric';

function tehranWallClock(date: Date): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? '0');
  return new Date(
    read('year'),
    read('month') - 1,
    read('day'),
    read('hour'),
    read('minute'),
    read('second'),
  );
}

export function formatJalali(date: Date, style: JalaliStyle = 'long'): string {
  const pattern = style === 'numeric' ? 'yyyy/MM/dd' : 'd MMMM yyyy';
  return toPersianDigits(format(tehranWallClock(date), pattern, { locale: faIR }));
}

export function jalaliYear(date: Date = new Date()): string {
  return toPersianDigits(format(tehranWallClock(date), 'yyyy', { locale: faIR }));
}

/** Parse `1404/09/01` or Persian-digit variant; returns UTC midnight for that Jalali day in Tehran. */
/** Accept Jalali `1404/09/01` or ISO string; optional end-of-day for inclusive filters. */
export function parseFilterDateParam(
  raw: string | null | undefined,
  mode: 'start' | 'end' = 'start',
): Date | undefined {
  if (!raw?.trim()) return undefined;
  const jalali = parseJalaliNumeric(raw.trim());
  if (jalali) {
    if (mode === 'end') return new Date(jalali.getTime() + 86_400_000 - 1);
    return jalali;
  }
  const iso = new Date(raw);
  if (Number.isNaN(iso.getTime())) return undefined;
  if (mode === 'end') return new Date(iso.getTime() + 86_400_000 - 1);
  return iso;
}

export function parseJalaliNumeric(input: string): Date | null {
  const normalized = normalizeDigits(input.trim());
  if (!/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(normalized)) return null;
  try {
    const parsed = parse(normalized, 'yyyy/MM/dd', new Date());
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  } catch {
    return null;
  }
}

const UNITS = [
  ['year', 60 * 60 * 24 * 365],
  ['month', 60 * 60 * 24 * 30],
  ['day', 60 * 60 * 24],
  ['hour', 60 * 60],
  ['minute', 60],
  ['second', 1],
] as const;

export function formatRelativeTime(date: Date, now: Date = new Date()): string {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const formatter = new Intl.RelativeTimeFormat('fa-IR', { numeric: 'auto' });
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size || unit === 'second') {
      return formatter.format(Math.trunc(seconds / size), unit);
    }
  }
  return formatter.format(0, 'second');
}
