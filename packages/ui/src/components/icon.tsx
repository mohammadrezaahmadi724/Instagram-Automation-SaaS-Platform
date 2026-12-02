import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';
import { appIcons, type AppIconName } from '../icons';

const sizeClass = {
  16: 'size-4',
  18: 'size-5',
  20: 'size-5',
  24: 'size-6',
} as const;

export type IconSize = keyof typeof sizeClass;

export function Icon({
  name,
  size = 18,
  flip = false,
  label,
  className,
  ...rest
}: {
  name: AppIconName;
  size?: IconSize;
  /** Mirror for RTL on directional icons */
  flip?: boolean;
  /** When set, exposes aria-label and role=img */
  label?: string;
  className?: string;
} & Omit<ComponentProps<'svg'>, 'name' | 'children'>) {
  const Lucide = appIcons[name];
  const a11y = label
    ? { role: 'img' as const, 'aria-label': label }
    : { 'aria-hidden': true as const };
  return (
    <Lucide
      className={cn(sizeClass[size], flip && 'rtl:-scale-x-100', className)}
      strokeWidth={1.75}
      {...a11y}
      {...rest}
    />
  );
}