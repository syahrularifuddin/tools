// Viewport units <-> px, and a fluid clamp() generator.

export type VpUnit = 'px' | 'vw' | 'vh' | 'vmin' | 'vmax' | 'svh' | 'lvh' | 'dvh';
export const VP_UNITS: VpUnit[] = ['px', 'vw', 'vh', 'vmin', 'vmax', 'svh', 'lvh', 'dvh'];

/**
 * width/height: the viewport with browser toolbars hidden (large viewport).
 * toolbar: how much browser UI takes when shown (small viewport = height − toolbar).
 * vh behaves like lvh in modern browsers; dvh is taken with toolbars showing, as on page load.
 */
export interface Viewport { width: number; height: number; toolbar: number }

export function validateViewport(v: Viewport): string | null {
  if (!(v.width > 0) || !(v.height > 0) || !Number.isFinite(v.width + v.height)) return 'Enter a viewport width and height above 0';
  if (!(v.toolbar >= 0) || v.toolbar >= v.height) return 'Toolbar height must be 0 or more and less than the viewport height';
  return null;
}

/** Pixels per 1 unit. */
export function unitPx(u: VpUnit, v: Viewport): number {
  const small = v.height - v.toolbar;
  switch (u) {
    case 'px': return 1;
    case 'vw': return v.width / 100;
    case 'vh': case 'lvh': return v.height / 100;
    case 'svh': case 'dvh': return small / 100;
    case 'vmin': return Math.min(v.width, v.height) / 100;
    case 'vmax': return Math.max(v.width, v.height) / 100;
  }
}

export function convertVp(value: number, from: VpUnit, to: VpUnit, v: Viewport): number {
  return (value * unitPx(from, v)) / unitPx(to, v);
}

/** Screen sizes in CSS px. Browser UI is not subtracted (toolbar 0); measure a real device with "Use my current viewport". */
export const DEVICES = [
  { name: 'iPhone 15', w: 393, h: 852 },
  { name: 'Pixel 8', w: 412, h: 915 },
  { name: 'iPad Air', w: 820, h: 1180 },
  { name: 'Laptop', w: 1366, h: 768 },
  { name: 'Desktop', w: 1440, h: 900 },
  { name: 'Full HD', w: 1920, h: 1080 },
];

export interface ClampInput { minSize: number; maxSize: number; minVw: number; maxVw: number; root: number }

export function validateClamp(c: ClampInput): string | null {
  if (![c.minSize, c.maxSize, c.minVw, c.maxVw, c.root].every(Number.isFinite)) return 'Fill in every field';
  if (c.root <= 0) return 'Root font size must be greater than 0';
  if (c.minVw < 0 || c.maxVw <= c.minVw) return 'Max viewport width must be greater than the min viewport width';
  return null;
}

const r4 = (n: number) => String(Number(n.toFixed(4)) + 0); // +0 turns -0 into 0

/**
 * Linear interpolation from minSize at minVw to maxSize at maxVw, as
 * clamp(lower, intercept rem + slope vw, upper). Works for shrinking sizes too.
 */
export function fluidClamp(c: ClampInput): { css: string; slopeVw: number; interceptRem: number } {
  const slope = (c.maxSize - c.minSize) / (c.maxVw - c.minVw);
  const intercept = c.minSize - slope * c.minVw;
  const lo = Math.min(c.minSize, c.maxSize) / c.root, hi = Math.max(c.minSize, c.maxSize) / c.root;
  const slopeVw = slope * 100, interceptRem = intercept / c.root;
  const sign = slopeVw < 0 ? '-' : '+';
  const css = `clamp(${r4(lo)}rem, ${r4(interceptRem)}rem ${sign} ${r4(Math.abs(slopeVw))}vw, ${r4(hi)}rem)`;
  return { css, slopeVw, interceptRem };
}

/** Size in px the clamp() gives at a viewport width. */
export function clampAt(c: ClampInput, vw: number): number {
  const slope = (c.maxSize - c.minSize) / (c.maxVw - c.minVw);
  const v = c.minSize + slope * (vw - c.minVw);
  return Math.min(Math.max(v, Math.min(c.minSize, c.maxSize)), Math.max(c.minSize, c.maxSize));
}
