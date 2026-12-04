import { css, num, type Rgba } from '../color-tools/color';

/** One colour blob: centre in % of the box, `size` = % of the box where it has faded to transparent. */
export interface MeshPoint { color: Rgba | null; x: number; y: number; size: number }

export const MAX_POINTS = 8;

export function validate(base: Rgba | null, pts: MeshPoint[]): string | null {
  if (!base) return 'The base colour is not a valid colour.';
  if (!pts.length) return 'Add at least one colour point.';
  for (const [i, p] of pts.entries()) {
    if (!p.color) return `Point ${i + 1} needs a valid colour.`;
    if (![p.x, p.y].every((v) => Number.isFinite(v) && v >= 0 && v <= 100)) return `Point ${i + 1}: X and Y must be between 0 and 100%.`;
    if (!Number.isFinite(p.size) || p.size <= 0 || p.size > 150) return `Point ${i + 1}: size must be above 0 and at most 150%.`;
  }
  return null;
}

/** Layered radial gradients, first point on top. Call only when validate() returned null. */
export function meshImage(pts: MeshPoint[]): string {
  return pts.map((p) => `radial-gradient(at ${num(p.x)}% ${num(p.y)}%, ${css(p.color!)} 0px, transparent ${num(p.size)}%)`).join(', ');
}

export function meshCode(base: Rgba, pts: MeshPoint[]): string {
  return `background-color: ${css(base)};\nbackground-image:\n  ${meshImage(pts).split(', radial').join(',\n  radial')};`;
}
