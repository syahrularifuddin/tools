// Document metadata helpers for pdf-inspector and pdf-remove-metadata. Pure.

/** The Info dictionary text entries we show and edit, in display order. */
export const TEXT_FIELDS = ['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer'] as const;
export const DATE_FIELDS = ['CreationDate', 'ModDate'] as const;
export type TextField = (typeof TEXT_FIELDS)[number];
export type DateField = (typeof DATE_FIELDS)[number];
export const LABELS: Record<TextField | DateField, string> = {
  Title: 'Title', Author: 'Author', Subject: 'Subject', Keywords: 'Keywords', Creator: 'Creator (app that made it)',
  Producer: 'Producer (PDF library)', CreationDate: 'Created', ModDate: 'Modified',
};

/**
 * PDF date string ("D:20261204065508+07'00'", parts after the year optional) to a Date; null when unreadable.
 * No offset means local time per the spec; "Z" means UTC.
 */
export function parsePdfDate(s: string | null | undefined): Date | null {
  if (!s) return null;
  const m = /^(?:D:)?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?\s*(?:([Zz])|([+-])(\d{2})'?(\d{2})?'?)?/.exec(s.trim());
  if (!m) return null;
  const [y, mo = 1, d = 1, h = 0, mi = 0, se = 0] = m.slice(1, 7).map((v, i) => (v === undefined ? [0, 1, 1, 0, 0, 0][i] : Number(v)));
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || se > 59) return null;
  if (!m[7] && !m[8]) return new Date(y, mo - 1, d, h, mi, se);
  const off = m[8] ? (m[8] === '-' ? -1 : 1) * (Number(m[9]) * 60 + Number(m[10] ?? 0)) : 0;
  return new Date(Date.UTC(y, mo - 1, d, h, mi, se) - off * 60000);
}

const p2 = (n: number) => String(n).padStart(2, '0');

/** Date -> the value of an <input type="datetime-local"> in local time ("2026-12-04T13:55"). */
export const toLocalInput = (d: Date | null) =>
  d && !Number.isNaN(d.getTime()) ? `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}` : '';

/** datetime-local value -> Date (local time); null when empty or invalid. */
export function fromLocalInput(v: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(v.trim());
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
  return d.getMonth() === +m[2] - 1 ? d : null;
}

/** pdf.js `getMetadata().info` reduced to our fields, strings trimmed; missing ones are ''. */
export function readInfo(info: Record<string, unknown> | null | undefined): Record<TextField | DateField, string> {
  const out = {} as Record<TextField | DateField, string>;
  for (const k of [...TEXT_FIELDS, ...DATE_FIELDS]) {
    const v = info?.[k];
    out[k] = typeof v === 'string' ? v.trim() : '';
  }
  return out;
}

/** "1.7" from pdf.js PDFFormatVersion; '' when unknown. */
export const pdfVersion = (info: Record<string, unknown> | null | undefined) => (typeof info?.PDFFormatVersion === 'string' ? info.PDFFormatVersion : '');
