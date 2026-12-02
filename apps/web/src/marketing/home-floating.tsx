'use client';

import type { HomeCmsDocument, HomeSectionView } from '@directora/core';
import { Icon } from '@directora/ui';
import Link from 'next/link';

export function HomeFloatingActions({
  cms,
  consult,
}: {
  cms: HomeCmsDocument | null;
  consult: HomeSectionView | undefined;
}) {
  const floating = cms?.floating;
  const whatsapp = floating?.whatsappHref?.trim();
  const phone = floating?.phoneHref?.trim();
  const showConsult = floating?.showConsultCta !== false && consult?.ctaHref;

  return (
    <>
      <div className="pointer-events-none fixed bottom-20 right-16 z-40 flex flex-col-reverse items-end gap-2 max-md:bottom-24 max-md:right-[4.25rem] md:bottom-6 md:left-4 md:right-auto md:flex-col md:items-start">
        {whatsapp ? (
          <a
            href={whatsapp}
            className="pointer-events-auto flex size-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg md:size-14"
            aria-label="واتساپ"
          >
            <Icon name="consent" size={24} className="text-white" />
          </a>
        ) : null}
        {phone ? (
          <a
            href={phone.startsWith('tel:') ? phone : `tel:${phone}`}
            className="pointer-events-auto flex size-12 items-center justify-center rounded-full bg-[#056FDF] text-white shadow-lg md:size-14"
            aria-label="تماس"
          >
            <Icon name="sms" size={24} className="text-white" />
          </a>
        ) : null}
        {showConsult && consult?.ctaHref ? (
          <Link
            href={consult.ctaHref}
            className="pointer-events-auto hidden rounded-full bg-[#FF8A3D] px-4 py-3 text-sm font-bold text-[#021739] shadow-lg md:inline-flex"
          >
            مشاوره
          </Link>
        ) : null}
      </div>
      <BackToTopButton />
    </>
  );
}

function BackToTopButton() {
  return (
    <a
      href="#hero"
      className="fixed bottom-6 right-4 z-40 flex size-12 items-center justify-center rounded-full border border-border bg-surface shadow-lg"
      aria-label="بازگشت به بالا"
    >
      <Icon name="arrowLeft" size={20} className="rotate-90" />
    </a>
  );
}