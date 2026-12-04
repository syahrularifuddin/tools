// Screen resolution maths: pixel counts, and PPI / dot pitch from a diagonal.
export { simplify, nearest, validateSides } from '../aspect-ratio/logic';

export const PRESETS = [
  { name: 'HD', w: 1280, h: 720 },
  { name: 'Full HD', w: 1920, h: 1080 },
  { name: 'QHD', w: 2560, h: 1440 },
  { name: '4K UHD', w: 3840, h: 2160 },
  { name: '5K', w: 5120, h: 2880 },
  { name: '8K UHD', w: 7680, h: 4320 },
];

export interface Screen { ppi: number; dotPitchMm: number; widthIn: number; heightIn: number }

/** Pixels per inch along the diagonal, and the physical size of the panel. */
export function screen(w: number, h: number, diagonalIn: number): Screen | null {
  if (!(w > 0 && h > 0 && diagonalIn > 0) || !Number.isFinite(w + h + diagonalIn)) return null;
  const diagPx = Math.hypot(w, h);
  const ppi = diagPx / diagonalIn;
  return { ppi, dotPitchMm: 25.4 / ppi, widthIn: w / ppi, heightIn: h / ppi };
}
