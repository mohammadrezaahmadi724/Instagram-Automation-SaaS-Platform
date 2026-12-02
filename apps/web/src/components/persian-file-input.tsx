'use client';

import { Button, Label } from '@directora/ui';
import { useId, useRef } from 'react';

type Props = {
  label: string;
  accept?: string;
  required?: boolean;
  onFile: (file: File | null) => void;
  fileName?: string | null;
};

export function PersianFileInput({ label, accept, required, onFile, fileName }: Props) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId}>{label}</Label>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        className="sr-only"
        accept={accept}
        required={required}
        onChange={(event) => onFile(event.target.files?.[0] ?? null)}
      />
      <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
        انتخاب تصویر رسید
      </Button>
      {fileName ? <p className="text-sm text-muted">{fileName}</p> : null}
    </div>
  );
}