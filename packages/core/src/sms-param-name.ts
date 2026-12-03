/**
 * Normalizes pattern variable names: bare identifiers only (no %, {}, # wrappers).
 */
export function normalizeSmsParamName(raw: string): { ok: true; name: string } | { ok: false; error: string } {
  let name = raw.trim();
  if (!name) {
    return { ok: false, error: 'نام پارامتر خالی است' };
  }
  const wrapped =
    /^%(.+)%$/.exec(name) ?? /^\{(.+)\}$/.exec(name) ?? /^#(.+)#$/.exec(name);
  if (wrapped?.[1]) {
    name = wrapped[1].trim();
  } else if (/[%{}#]/.test(name)) {
    return {
      ok: false,
      error: 'فقط نام متغیر را بدون % و {} و # بنویسید (مثلاً code)',
    };
  }
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    return { ok: false, error: 'نام پارامتر نامعتبر است' };
  }
  return { ok: true, name };
}