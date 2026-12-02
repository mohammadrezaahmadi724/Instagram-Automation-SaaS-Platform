const GSM_BASIC =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞ ÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
const GSM_EXTENDED = '^{}\\[~]|€';

export type SmsEncoding = 'GSM-7' | 'UCS-2';

export type SmsPartCount = {
  encoding: SmsEncoding;
  units: number;
  parts: number;
};

function isGsmChar(char: string) {
  return GSM_BASIC.includes(char) || GSM_EXTENDED.includes(char);
}

export function detectSmsEncoding(text: string): SmsEncoding {
  for (const char of text) {
    if (!isGsmChar(char)) return 'UCS-2';
  }
  return 'GSM-7';
}

export function countSmsParts(text: string): SmsPartCount {
  const encoding = detectSmsEncoding(text);
  if (encoding === 'GSM-7') {
    let units = 0;
    for (const char of text) {
      units += GSM_EXTENDED.includes(char) ? 2 : 1;
    }
    const single = 160;
    const multi = 153;
    const parts = units <= single ? 1 : Math.ceil(units / multi);
    return { encoding, units, parts };
  }
  const units = [...text].length;
  const single = 70;
  const multi = 67;
  const parts = units <= single ? 1 : Math.ceil(units / multi);
  return { encoding, units, parts };
}

export function validateMarketingSmsBody(body: string, options?: { autoOptOut?: boolean }) {
  const trimmed = body.trim();
  if (!trimmed.includes('دایرکتورا')) {
    return { ok: false as const, error: 'متن باید نام برند «دایرکتورا» را داشته باشد' };
  }
  if (!options?.autoOptOut && !trimmed.includes('لغو11')) {
    return { ok: false as const, error: 'متن تبلیغاتی باید «لغو11» داشته باشد' };
  }
  return { ok: true as const, parts: countSmsParts(trimmed) };
}