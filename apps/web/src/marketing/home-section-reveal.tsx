'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function HomeSectionReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    el.classList.add('home-reveal-armed');

    const reveal = () => {
      el.classList.add('home-reveal-visible');
    };

    const rect = el.getBoundingClientRect();
    const inView = rect.top < window.innerHeight * 1.02 && rect.bottom > 0;
    if (inView) {
      reveal();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          reveal();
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