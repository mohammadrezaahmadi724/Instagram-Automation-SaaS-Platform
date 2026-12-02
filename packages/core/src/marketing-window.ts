export type SmsMarketingWindow = { start: string; end: string };

const defaultWindow: SmsMarketingWindow = { start: '09:00', end: '21:00' };

function parseHm(value: string) {
  const parts = value.split(':').map((part) => Number(part));
  const h = parts[0];
  const m = parts[1];
  if (h === undefined || m === undefined || !Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

/** Iran uses a fixed UTC+3:30 offset (no DST). */
function tehranMinutes(date: Date) {
  const shifted = new Date(date.getTime() + (3 * 60 + 30) * 60_000);
  return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
}

export function isWithinSmsMarketingWindow(date: Date, window: SmsMarketingWindow = defaultWindow) {
  const start = parseHm(window.start);
  const end = parseHm(window.end);
  if (start === null || end === null) return true;
  const now = tehranMinutes(date);
  return now >= start && now < end;
}

export function nextSmsMarketingWindowStart(date: Date, window: SmsMarketingWindow = defaultWindow) {
  const start = parseHm(window.start);
  const end = parseHm(window.end);
  if (start === null || end === null) return date;
  if (isWithinSmsMarketingWindow(date, window)) return date;
  const now = tehranMinutes(date);
  const waitMin = now >= end ? 24 * 60 - now + start : start - now;
  return new Date(date.getTime() + waitMin * 60_000);
}

export function defaultSmsMarketingWindow() {
  return defaultWindow;
}