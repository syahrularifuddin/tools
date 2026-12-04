// Font size and line height at given viewport widths, for a fluid clamp() or a min/max pair.
// The clamp() maths and line-height rule live in clamp-generator.
import { parseClamp, evalClamp, lineHeightFor, makeClamp, validate, type ClampInput, type ParsedClamp } from '../clamp-generator/logic';

export { parseClamp, makeClamp, validate, type ParsedClamp };

export const MAX_WIDTHS = 30;

/** "320, 768 1440" → sorted unique widths, or an error message. */
export function parseWidths(text: string): number[] | string {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  if (!parts.length) return 'Enter at least one viewport width';
  const out = new Set<number>();
  for (const p of parts) {
    const n = Number(p.replace(/px$/i, ''));
    if (!Number.isFinite(n) || n <= 0 || n > 100000) return `"${p}" is not a width in px`;
    out.add(n);
  }
  if (out.size > MAX_WIDTHS) return `Use at most ${MAX_WIDTHS} widths`;
  return [...out].sort((a, b) => a - b);
}

/** A min/max pair as the same shape parseClamp returns. */
export function fromSizes(c: ClampInput): ParsedClamp {
  const r = makeClamp(c, 'px');
  return { min: c.minSize, max: c.maxSize, intercept: r.intercept, slope: r.slope };
}

export interface Row { width: number; px: number; rem: number; lineHeight: number; ratio: number }

export function sizesAt(p: ParsedClamp, widths: number[], root: number): Row[] {
  return widths.map((width) => {
    const px = evalClamp(p, width);
    const lh = lineHeightFor(px);
    return { width, px, rem: px / root, lineHeight: lh.px, ratio: lh.ratio };
  });
}
