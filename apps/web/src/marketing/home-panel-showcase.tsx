import type { AppIconName } from '@directora/ui';
import { Icon } from '@directora/ui';

type Tile = { icon: AppIconName; title: string; desc: string };

const WHY_TILES: Tile[] = [
  { icon: 'dashboard', title: 'داشبورد', desc: 'خلاصه روزانه' },
  { icon: 'automations', title: 'دستورها', desc: 'پاسخ خودکار' },
  { icon: 'chart', title: 'گزارش', desc: 'روند فعالیت' },
  { icon: 'consent', title: 'گفتگو', desc: 'دایرکت و استوری' },
];

const IRAN_TILES: Tile[] = [
  { icon: 'billing', title: 'تومان', desc: 'قیمت شفاف' },
  { icon: 'book', title: 'راهنمای فارسی', desc: 'گام‌به‌گام' },
  { icon: 'users', title: 'تیم ایرانی', desc: 'چند نقش' },
  { icon: 'help', title: 'پشتیبانی', desc: 'مسیر تماس' },
];

export function PanelShowcase({ variant }: { variant: 'why' | 'iran' }) {
  const tiles = variant === 'iran' ? IRAN_TILES : WHY_TILES;
  const title = variant === 'iran' ? 'نمای شماتیک برای کسب‌وکار ایرانی' : 'نمای شماتیک پنل دایرکتورا';
  return (
    <div
      className={`relative overflow-hidden rounded-3xl border p-5 shadow-inner ${
        variant === 'iran'
          ? 'border-white/25 bg-gradient-to-br from-[#056FDF]/30 to-[#09C7FF]/15 text-white'
          : 'border-[#056FDF]/20 bg-gradient-to-bl from-[#056FDF]/10 to-[#09C7FF]/5'
      }`}
    >
      <p className={`mb-4 text-center text-xs font-semibold ${variant === 'iran' ? 'text-white/90' : 'text-muted'}`}>
        {title} — بدون دادهٔ زنده
      </p>
      <ul className="grid grid-cols-2 gap-3">
        {tiles.map((tile) => (
          <li
            key={tile.title}
            className={`flex flex-col gap-2 rounded-2xl p-4 shadow-sm ${
              variant === 'iran' ? 'border border-white/20 bg-white/10' : 'bg-surface/95'
            }`}
          >
            <Icon
              name={tile.icon}
              size={24}
              className={variant === 'iran' ? 'text-[#09C7FF]' : 'text-[#056FDF]'}
              label={tile.title}
            />
            <p className={`text-sm font-bold ${variant === 'iran' ? 'text-white' : 'text-foreground'}`}>{tile.title}</p>
            <p className={`text-xs ${variant === 'iran' ? 'text-white/90' : 'text-subtle'}`}>{tile.desc}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** پیش‌نمایش محصول وقتی ویدیوی CMS نیست */
export function HowItWorksMockup() {
  return (
    <HowMockupCard>
      <HowMockupBanner />
      <ul className="grid gap-2 p-4 sm:grid-cols-3">
        {[
          { icon: 'send' as const, t: 'پیام خودکار' },
          { icon: 'instagram' as const, t: 'اتصال پیج' },
          { icon: 'check' as const, t: 'نتیجه در پنل' },
        ].map((item) => (
          <li key={item.t} className="flex flex-col items-center gap-2 rounded-xl bg-surface-sunken/80 p-3 text-center text-sm">
            <Icon name={item.icon} size={24} className="text-[#056FDF]" label={item.t} />
            <span className="font-medium">{item.t}</span>
          </li>
        ))}
      </ul>
      <p className="border-t border-border/60 px-4 py-2 text-center text-xs text-muted">نمای محصول — ویدیو از CMS قابل بارگذاری است</p>
    </HowMockupCard>
  );
}

function HowMockupCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-3xl border-2 border-[#056FDF]/25 bg-surface shadow-xl">{children}</div>
  );
}

function HowMockupBanner() {
  return (
    <div className="bg-gradient-to-l from-[#056FDF] to-[#09C7FF] px-4 py-3 text-center text-sm font-bold text-white">
      مسیر کار در پنل (نمونه)
    </div>
  );
}