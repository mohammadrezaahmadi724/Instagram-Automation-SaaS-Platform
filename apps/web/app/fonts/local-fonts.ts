import localFont from 'next/font/local';

/** Persian + Arabic presentation + basic Latin (body UI and mixed copy). */
const VAZIRMATN_UNICODE_RANGE =
  'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF,U+200C,U+200D,U+0020-007E,U+00A0-00FF,U+0100-017F';

export const vazirmatn = localFont({
  src: './Vazirmatn[wght].woff2',
  variable: '--font-sans',
  display: 'swap',
  weight: '100 900',
  preload: true,
  declarations: [{ prop: 'unicode-range', value: VAZIRMATN_UNICODE_RANGE }],
});

/** Code / IDs — load only on routes that import this (admin, design catalog). */
export const jetbrainsMono = localFont({
  src: './JetBrainsMono[wght].woff2',
  variable: '--dr-font-mono',
  display: 'swap',
  weight: '100 800',
  preload: false,
});