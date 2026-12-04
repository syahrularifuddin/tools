// Aspect ratio maths: GCD simplification, nearest named ratio, scaling.

export function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function validateSides(w: number, h: number): string | null {
  if (!Number.isFinite(w) || !Number.isFinite(h)) return 'Enter a width and a height';
  if (w <= 0 || h <= 0) return 'Width and height must be greater than 0';
  if (w > 1e9 || h > 1e9) return 'Keep sides under 1,000,000,000';
  return null;
}

/** Simplest whole-number ratio. Decimals (e.g. 1.85 × 1) are scaled up to 6 places first. */
export function simplify(w: number, h: number): [number, number] {
  const whole = (x: number) => Math.abs(x - Math.round(x)) < 1e-9 * Math.max(1, x);
  let k = 1;
  while (k < 1e6 && !(whole(w * k) && whole(h * k))) k *= 10;
  const a = Math.round(w * k), b = Math.round(h * k);
  const g = gcd(a, b) || 1;
  return [a / g, b / g];
}

export interface Named { label: string; value: number }
/** Common landscape ratios ("21:9" ultrawide is really 64:27); portrait inputs are matched against their inverses. */
export const COMMON: Named[] = [
  { label: '1:1', value: 1 }, { label: '5:4', value: 5 / 4 }, { label: '4:3', value: 4 / 3 },
  { label: '3:2', value: 3 / 2 }, { label: '16:10', value: 16 / 10 }, { label: '16:9', value: 16 / 9 },
  { label: '1.85:1', value: 1.85 }, { label: '2:1', value: 2 }, { label: '21:9', value: 64 / 27 },
  { label: '2.39:1', value: 2.39 }, { label: '32:9', value: 32 / 9 },
];

/** Nearest common ratio and the relative error of w/h against it (0.01 = 1 %). */
export function nearest(w: number, h: number): { label: string; error: number } {
  const portrait = h > w;
  const r = portrait ? h / w : w / h;
  let best = COMMON[0];
  for (const c of COMMON) if (Math.abs(Math.log(r / c.value)) < Math.abs(Math.log(r / best.value))) best = c;
  const label = portrait ? best.label.split(':').reverse().join(':') : best.label;
  return { label, error: r / best.value - 1 };
}

/** Other side for a ratio rw:rh given one side. */
export function heightFor(width: number, rw: number, rh: number): number {
  return (width * rh) / rw;
}
export function widthFor(height: number, rw: number, rh: number): number {
  return (height * rw) / rh;
}
