'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function HomeSectionReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.classList.add('home-reveal-visible');
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.classList.add('home-reveal-visible');
          observer.disconnect();
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -4% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className ? `home-reveal ${className}` : 'home-reveal'}>
      {children}
    </div>
  );
}