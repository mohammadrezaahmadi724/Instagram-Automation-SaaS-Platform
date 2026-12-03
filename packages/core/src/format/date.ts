import { format, parse } from 'date-fns-jalali';
import { faIR } from 'date-fns-jalali/locale';
import { normalizeDigits, toPersianDigits } from './digits.js';

export type JalaliStyle = 'long' | 'numeric';

type JalaliParts = { year: number; month: number; day: number };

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

export function jalaliPartsTehran(instant: Date): JalaliParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    calendar: 'persian',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? '0');
  return { year: read('year'), month: read('month'), day: read('day') };
}

function tehranWallTimeParts(instant: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    fractionalSecondDigits: 3,
    hourCycle: 'h23',
  }).formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? '0');
  return {
    hour: read('hour'),
    minute: read('minute'),
    second: read('second'),
    millisecond: read('fractionalSecond'),
  };
}

function compareJalali(a: JalaliParts, b: JalaliParts): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

function findAnyInstantOnJalaliDay(target: JalaliParts): number {
  let lo = Date.UTC(2000, 0, 1);
  let hi = Date.UTC(2050, 0, 1);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const j = jalaliPartsTehran(new Date(mid));
    if (compareJalali(j, target) < 0) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Midnight (00:00:00.000) on a Jalali calendar day in Asia/Tehran, as UTC instant. */
export function jalaliTehranDayStart(jy: number, jm: number, jd: number): Date {
  const target: JalaliParts = { year: jy, month: jm, day: jd };
  if (!Number.isFinite(jy) || !Number.isFinite(jm) || !Number.isFinite(jd)) {
    throw new Error(`invalid jalali date: ${jy}/${jm}/${jd}`);
  }
  let anchor = findAnyInstantOnJalaliDay(target);
  for (let step = 0; step < 60 * 48; step += 1) {
    const instant = new Date(anchor);
    const j = jalaliPartsTehran(instant);
    if (compareJalali(j, target) < 0) {
      anchor += 60_000;
      continue;
    }
    if (compareJalali(j, target) > 0) {
      anchor -= 60_000;
      continue;
    }
    const wall = tehranWallTimeParts(instant);
    if (wall.hour === 0 && wall.minute === 0 && wall.second === 0 && wall.millisecond === 0) {
      return instant;
    }
    if (wall.hour === 0 && wall.minute === 0 && wall.second === 0) {
      return new Date(instant.getTime() - wall.millisecond);
    }
    anchor -= 60_000;
  }
  throw new Error(`could not resolve tehran midnight for ${jy}/${jm}/${jd}`);
}

export function formatJalali(date: Date, style: JalaliStyle = 'long'): string {
  const pattern = style === 'numeric' ? 'yyyy/MM/dd' : 'd MMMM yyyy';
  return toPersianDigits(format(tehranWallClock(date), pattern, { locale: faIR }));
}

export function jalaliYear(date: Date = new Date()): string {
  return toPersianDigits(format(tehranWallClock(date), 'yyyy', { locale: faIR }));
}

/** Parse `1404/09/01` or Persian-digit variant (legacy local parse; not Tehran day bounds). */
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

const UNITS = [
  ['year', 60 * 60 * 24 * 365],
  ['month', 60 * 60 * 24 * 30],
  ['day', 60 * 60 * 24],
  ['hour', 60 * 60],
  ['minute', 60],
  ['second', 1],
] as const;

export function currentJalaliYearMonthTehran(now: Date = new Date()): { year: number; month: number } {
  const { year, month } = jalaliPartsTehran(now);
  return { year, month };
}

/** Inclusive start and exclusive next-month start (Asia/Tehran Jalali boundaries). */
export function jalaliMonthRangeTehran(
  year: number,
  month: number,
): { start: Date; nextMonthStart: Date; end: Date } {
  const start = jalaliTehranDayStart(year, month, 1);
  const next =
    month >= 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  const nextMonthStart = jalaliTehranDayStart(next.year, next.month, 1);
  return { start, nextMonthStart, end: new Date(nextMonthStart.getTime() - 1) };
}

export function previousJalaliMonthTehran(
  year: number,
  month: number,
): { year: number; month: number } {
  return month <= 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

export function jalaliDayKeyTehran(date: Date): string {
  const { year, month, day } = jalaliPartsTehran(date);
  return `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
}

function nextJalaliDayStart(start: Date): Date {
  let probe = new Date(start.getTime() + 22 * 3600_000);
  for (let i = 0; i < 96; i += 1) {
    const dayStart = jalaliTehranDayStart(
      jalaliPartsTehran(probe).year,
      jalaliPartsTehran(probe).month,
      jalaliPartsTehran(probe).day,
    );
    if (dayStart.getTime() > start.getTime()) return dayStart;
    probe = new Date(probe.getTime() + 3600_000);
  }
  throw new Error('could not resolve next jalali day start');
}

/** Last N calendar days in Tehran (oldest first), with Jalali labels. */
export function lastTehranJalaliDays(
  count: number,
  now: Date = new Date(),
): { key: string; label: string; start: Date; end: Date; nextStart: Date }[] {
  const days: { key: string; label: string; start: Date; end: Date; nextStart: Date }[] = [];
  let point = now;
  for (let i = 0; i < count; i += 1) {
    const { year, month, day } = jalaliPartsTehran(point);
    const start = jalaliTehranDayStart(year, month, day);
    const key = jalaliDayKeyTehran(start);
    const nextStart = nextJalaliDayStart(start);
    const end = new Date(nextStart.getTime() - 1);
    days.unshift({ key, label: formatJalali(start, 'numeric'), start, end, nextStart });
    point = new Date(start.getTime() - 1);
  }
  return days;
}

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