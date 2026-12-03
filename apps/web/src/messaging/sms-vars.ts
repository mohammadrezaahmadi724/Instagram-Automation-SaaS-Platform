import { formatJalali, formatRialAsToman, utcMonthPeriodKey } from '@directora/core';

export { utcMonthPeriodKey };

const TEHRAN = 'Asia/Tehran';

export function tehranDateParts(date: Date): { date: string; time: string } {
  const dateFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TEHRAN,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
  const timeFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: TEHRAN,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return { date: formatJalali(date), time: timeFmt.replace(':', '٫') };
}

export function amountTomanFromRial(rial: bigint | number): string {
  return formatRialAsToman(rial).replace(' تومان', '');
}
