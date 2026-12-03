import { existsSync } from 'node:fs';
import path from 'node:path';
import Image from 'next/image';

export function BrandMark() {
  const logo = path.join(process.cwd(), 'public', 'brand', 'directora-logo.png');
  if (existsSync(logo)) {
    return (
      <span className="inline-flex rounded-lg bg-brand-plate p-3">
        <Image
          src="/brand/directora-logo.png"
          alt="لوگوی دایرکتورا"
          width={160}
          height={48}
          priority
        />
      </span>
    );
  }
  return <span className="text-xl font-extrabold">دایرکتورا</span>;
}