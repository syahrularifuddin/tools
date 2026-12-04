// Font types and display helpers. The sfnt reader itself is parse.ts, loaded when a file is opened.

export type FontFormat = 'ttf' | 'otf' | 'ttc' | 'woff' | 'woff2';

export interface FontInfo {
  format: FontFormat;
  names: Partial<Record<NameKey, string>>;
  unitsPerEm?: number;
  ascender?: number; descender?: number; lineGap?: number;
  typoAscender?: number; typoDescender?: number; typoLineGap?: number;
  winAscent?: number; winDescent?: number;
  xHeight?: number; capHeight?: number;
  weightClass?: number; widthClass?: number;
  italic?: boolean;
  numGlyphs?: number;
  /** Code points with a glyph, ascending. */
  codePoints: number[];
  tables: string[];
}

export const NAME_IDS = {
  copyright: 0, family: 1, subfamily: 2, fullName: 4, version: 5, postscript: 6,
  manufacturer: 8, designer: 9, license: 13, typoFamily: 16, typoSubfamily: 17,
} as const;
export type NameKey = keyof typeof NAME_IDS;

export class FontError extends Error {}

/** Characters worth drawing in a glyph grid: no controls, surrogates or whitespace-only code points. */
export const drawable = (cp: number) => !(cp < 0x21 || (cp >= 0x7f && cp <= 0xa0) || (cp >= 0xd800 && cp <= 0xdfff) || cp === 0xad);

export const hexCp = (cp: number) => 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');

const WEIGHTS: Record<number, string> = { 100: 'Thin', 200: 'Extra Light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' };
export const weightName = (w: number) => WEIGHTS[Math.round(w / 100) * 100] ?? '';

/** A value in font units as em, e.g. 1638 of 2048 → "0.8 em". */
export function em(units: number | undefined, upm: number | undefined): string {
  if (units === undefined || !upm) return '—';
  return `${Number((units / upm).toFixed(3))} em`;
}

const MIME: Record<FontFormat, string> = { ttf: 'truetype', otf: 'opentype', ttc: 'collection', woff: 'woff', woff2: 'woff2' };

/** A ready @font-face rule for this file. */
export function fontFaceCss(family: string, file: string, format: FontFormat, weight = 400, italic = false): string {
  const fam = family.replace(/["\\]/g, '');
  return `@font-face {
  font-family: "${fam}";
  src: url("${file.replace(/["\\]/g, '')}") format("${MIME[format]}");
  font-weight: ${weight};
  font-style: ${italic ? 'italic' : 'normal'};
  font-display: swap;
}

body {
  font-family: "${fam}", system-ui, sans-serif;
}`;
}

/** Ratios measured from canvas text metrics (per 1 px of font size). */
export interface Measured { ascent: number; descent: number; xHeight: number; capHeight: number; avgWidth: number }

export function ratios(m: { ascent: number; descent: number; x: number; cap: number; width: number; chars: number }, size: number): Measured | null {
  if (!(size > 0) || !m.chars) return null;
  const r = (v: number) => (Number.isFinite(v) ? v / size : 0);
  return { ascent: r(m.ascent), descent: r(m.descent), xHeight: r(m.x), capHeight: r(m.cap), avgWidth: r(m.width / m.chars) };
}
