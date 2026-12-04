// Size facts for an image: aspect ratio, megapixels, orientation. Pure.

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

const COMMON: [number, number][] = [[1, 1], [5, 4], [4, 3], [3, 2], [16, 10], [5, 3], [16, 9], [2, 1], [21, 9], [3, 1]];

/** Reduced ratio ("3:2") and, for awkward sizes, the nearest common one within 1 % ("≈ 16:9"). */
export function aspect(w: number, h: number): { exact: string; nearest: string | null } {
  if (!(w > 0 && h > 0) || !Number.isInteger(w) || !Number.isInteger(h)) return { exact: '—', nearest: null };
  const g = gcd(w, h), a = w / g, b = h / g;
  const exact = `${a}:${b}`;
  if (a <= 32 && b <= 32) return { exact, nearest: null };
  const r = w / h;
  let best: string | null = null, err = 0.01;
  for (const [x, y] of COMMON) {
    for (const [p, q] of x === y ? [[x, y]] : [[x, y], [y, x]]) {
      const e = Math.abs(r / (p / q) - 1);
      if (e < err) { err = e; best = `${p}:${q}`; }
    }
  }
  return { exact, nearest: best };
}

export const megapixels = (w: number, h: number) => (w * h) / 1e6;

export function shape(w: number, h: number): 'Landscape' | 'Portrait' | 'Square' {
  return w === h ? 'Square' : w > h ? 'Landscape' : 'Portrait';
}

/** Size as shown on screen: EXIF orientations 5–8 swap width and height. */
export function displayed(w: number, h: number, orientation: number): { w: number; h: number } {
  return orientation >= 5 && orientation <= 8 ? { w: h, h: w } : { w, h };
}

/** Print size in cm and inches at a given dpi. */
export function printSize(w: number, h: number, dpi: number): { cm: string; inch: string } {
  const i = (n: number) => n / dpi;
  const f = (n: number) => (Math.round(n * 10) / 10).toString();
  return { inch: `${f(i(w))} × ${f(i(h))} in`, cm: `${f(i(w) * 2.54)} × ${f(i(h) * 2.54)} cm` };
}
