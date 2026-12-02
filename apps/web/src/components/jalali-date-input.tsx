'use client';

import { formatJalali, parseJalaliNumeric } from '@directora/core';
import { Input, Label } from '@directora/ui';
import { useState } from 'react';

type Props = {
  label: string;
  value: string;
  onChange: (jalali: string) => void;
  id?: string;
  placeholder?: string;
  className?: string;
};

export function jalaliToIsoParam(jalali: string): string {
  const trimmed = jalali.trim();
  if (!trimmed) return '';
  const parsed = parseJalaliNumeric(trimmed);
  return parsed ? parsed.toISOString() : trimmed;
}

export function isoToJalaliInput(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return formatJalali(date, 'numeric').replace(/\u200e/g, '');
}

export function JalaliDateInput({ label, value, onChange, id, placeholder, className }: Props) {
  const inputId = id ?? `jalali-${label}`;
  const [draft, setDraft] = useState(value);

  return (
    <div className={`flex flex-col gap-1 ${className ?? ''}`}>
        <Label htmlFor={inputId}>{label}</Label>
        <Input
          id={inputId}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            const trimmed = draft.trim();
            if (!trimmed) {
              onChange('');
              return;
            }
            const parsed = parseJalaliNumeric(trimmed);
            if (!parsed) {
              onChange(trimmed);
              return;
            }
            const normalized = formatJalali(parsed, 'numeric').replace(/\u200e/g, '');
            setDraft(normalized);
            onChange(normalized);
          }}
          placeholder={placeholder ?? '۱۴۰۵/۰۹/۱۸'}
          dir="ltr"
          inputMode="numeric"
          aria-label={label}
        />
    </div>
  );
}