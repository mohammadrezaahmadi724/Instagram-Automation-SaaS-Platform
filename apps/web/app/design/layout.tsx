import type { ReactNode } from 'react';
import { jetbrainsMono } from '../fonts/local-fonts';

export default function DesignLayout({ children }: { children: ReactNode }) {
  return <div className={jetbrainsMono.variable}>{children}</div>;
}