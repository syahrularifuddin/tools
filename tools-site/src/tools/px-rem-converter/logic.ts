// CSS length conversions around a root (html) and parent font size.
// CSS fixes 1in = 96px = 72pt, so 1px = 0.75pt.

export type CssUnit = 'px' | 'rem' | 'em' | 'pt' | 'pct';
export const UNITS: CssUnit[] = ['px', 'rem', 'em', 'pt', 'pct'];

export function validateSizes(root: number, parent: number): string | null {
  if (!(root > 0) || !Number.isFinite(root)) return 'Root font size must be greater than 0';
  if (!(parent > 0) || !Number.isFinite(parent)) return 'Parent font size must be greater than 0';
  return null;
}

/** Value in `u` → CSS pixels. `pct` is percent of the root font size. */
export function toPx(u: CssUnit, v: number, root: number, parent: number): number {
  switch (u) {
    case 'px': return v;
    case 'rem': return v * root;
    case 'em': return v * parent;
    case 'pt': return (v * 4) / 3;
    case 'pct': return (v / 100) * root;
  }
}

export function fromPx(u: CssUnit, px: number, root: number, parent: number): number {
  switch (u) {
    case 'px': return px;
    case 'rem': return px / root;
    case 'em': return px / parent;
    case 'pt': return px * 0.75;
    case 'pct': return (px / root) * 100;
  }
}

export const COMMON_PX = [1, 2, 4, 6, 8, 10, 12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 96, 128];

/** Round to 4 decimals and drop float noise, as CSS text. */
export function cssNum(n: number): string {
  return String(Number(n.toFixed(4)));
}

/** A :root block of custom properties, one per pixel value, in rem. */
export function cssScale(pxs: number[], root: number): string {
  const lines = pxs.map((p) => `  --size-${p}: ${cssNum(p / root)}rem; /* ${p}px */`);
  return `:root {\n${lines.join('\n')}\n}`;
}
