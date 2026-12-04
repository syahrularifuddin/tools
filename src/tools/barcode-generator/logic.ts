// Barcode input rules and GS1 check digits. Drawing is done by the lazily loaded `jsbarcode`.

export type Format = 'CODE128' | 'EAN13' | 'UPC' | 'EAN8' | 'CODE39';

export const formats: { value: Format; label: string }[] = [
  { value: 'CODE128', label: 'Code 128' },
  { value: 'EAN13', label: 'EAN-13' },
  { value: 'UPC', label: 'UPC-A' },
  { value: 'EAN8', label: 'EAN-8' },
  { value: 'CODE39', label: 'Code 39' },
];

export const samples: Record<Format, string> = {
  CODE128: 'Halo-Tools 123',
  EAN13: '400638133393',
  UPC: '03600029145',
  EAN8: '9638507',
  CODE39: 'HALO-123',
};

/** Length of the full number (with check digit) for GS1 formats. */
const gs1Length: Partial<Record<Format, number>> = { EAN13: 13, UPC: 12, EAN8: 8 };

export const hints: Record<Format, string> = {
  CODE128: 'Any ASCII text: letters, digits, spaces and symbols, up to 80 characters.',
  EAN13: 'Enter 12 digits and the check digit is added, or all 13 to check it.',
  UPC: 'Enter 11 digits and the check digit is added, or all 12 to check it.',
  EAN8: 'Enter 7 digits and the check digit is added, or all 8 to check it.',
  CODE39: 'A–Z, 0–9, space and - . $ / + %. Lowercase is converted to uppercase.',
};

/**
 * GS1 mod-10 check digit for the data digits (without the check digit).
 * From the rightmost data digit, weights alternate 3, 1, 3, 1…
 */
export function mod10(digits: string): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const d = digits.charCodeAt(digits.length - 1 - i) - 48;
    sum += d * (i % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10;
}

export interface Checked {
  /** Value to encode (full number for GS1 formats). */
  data: string;
  error: string;
  /** GS1 formats only: the check digit and whether we added it. */
  check?: { digit: number; added: boolean };
}

export function prepare(format: Format, raw: string): Checked {
  const text = raw.trim();
  if (!text) return { data: '', error: 'Enter a value to encode.' };
  const len = gs1Length[format];
  if (len) {
    const digits = text.replace(/[\s-]/g, '');
    if (!/^\d+$/.test(digits)) return { data: '', error: 'Use digits only.' };
    if (digits.length === len - 1) {
      const digit = mod10(digits);
      return { data: digits + digit, error: '', check: { digit, added: true } };
    }
    if (digits.length === len) {
      const digit = mod10(digits.slice(0, -1));
      const given = Number(digits.at(-1));
      if (digit !== given) return { data: '', error: `Check digit should be ${digit}, not ${given}.`, check: { digit, added: false } };
      return { data: digits, error: '', check: { digit, added: false } };
    }
    return { data: '', error: `Needs ${len - 1} or ${len} digits (you entered ${digits.length}).` };
  }
  if (format === 'CODE39') {
    const up = text.toUpperCase();
    const bad = [...new Set(up.replace(/[0-9A-Z\-. $/+%]/g, ''))];
    if (bad.length) return { data: '', error: `Code 39 cannot encode: ${bad.join(' ')}` };
    if (up.length > 40) return { data: '', error: 'Keep Code 39 to 40 characters or fewer.' };
    return { data: up, error: '' };
  }
  // Code 128: ASCII 0–127.
  const bad = [...new Set(text.replace(/[\x00-\x7f]/g, ''))];
  if (bad.length) return { data: '', error: `Code 128 cannot encode: ${bad.join(' ')}` };
  if (text.length > 80) return { data: '', error: 'Keep Code 128 to 80 characters or fewer.' };
  return { data: text, error: '' };
}
