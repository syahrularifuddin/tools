// Pixels <-> print size at a given DPI (dots/pixels per inch).

export type LenUnit = 'in' | 'cm' | 'mm';
export const PER_INCH: Record<LenUnit, number> = { in: 1, cm: 2.54, mm: 25.4 };

export function validateDpi(dpi: number): string | null {
  if (!Number.isFinite(dpi)) return 'Enter a resolution in DPI';
  if (dpi <= 0) return 'DPI must be greater than 0';
  return null;
}

/** Printed length of `px` pixels at `dpi`, in `unit`. */
export function printLength(px: number, dpi: number, unit: LenUnit): number {
  return (px / dpi) * PER_INCH[unit];
}

/** Pixels needed to print `length` (in `unit`) at `dpi`. */
export function pixelsFor(length: number, dpi: number, unit: LenUnit): number {
  return (length / PER_INCH[unit]) * dpi;
}

/** Paper sizes in millimetres, portrait. */
export const PAPERS = [
  { name: '4 × 6 in photo', w: 101.6, h: 152.4 },
  { name: '5 × 7 in photo', w: 127, h: 177.8 },
  { name: 'A5', w: 148, h: 210 },
  { name: '8 × 10 in photo', w: 203.2, h: 254 },
  { name: 'A4', w: 210, h: 297 },
  { name: 'US Letter', w: 215.9, h: 279.4 },
  { name: 'US Legal', w: 215.9, h: 355.6 },
  { name: 'A3', w: 297, h: 420 },
  { name: 'Tabloid', w: 279.4, h: 431.8 },
  { name: 'A2', w: 420, h: 594 },
];

/** Effective DPI when the image is scaled to fit the paper (best orientation, no cropping). */
export function fitDpi(wpx: number, hpx: number, paperWmm: number, paperHmm: number): number {
  const a = Math.min(wpx / (paperWmm / 25.4), hpx / (paperHmm / 25.4));
  const b = Math.min(wpx / (paperHmm / 25.4), hpx / (paperWmm / 25.4));
  return Math.max(a, b);
}

export function quality(dpi: number): string {
  if (dpi >= 300) return 'Excellent';
  if (dpi >= 200) return 'Good';
  if (dpi >= 150) return 'Fair';
  return 'Low';
}
