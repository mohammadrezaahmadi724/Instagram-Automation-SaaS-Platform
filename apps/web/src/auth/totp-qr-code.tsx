'use client';

import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

export function TotpQrCode({ uri, label }: { uri: string; label: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!uri) {
      setDataUrl(null);
      return;
    }
    void QRCode.toDataURL(uri, { margin: 1, width: 220, errorCorrectionLevel: 'M' })
      .then(setDataUrl)
      .catch(() => setDataUrl(null));
  }, [uri]);

  if (!dataUrl) return null;

  return (
    <img
      src={dataUrl}
      alt={label}
      width={220}
      height={220}
      className="rounded border border-border bg-white p-2"
    />
  );
}