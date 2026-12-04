import { num } from '../color-tools/color';

/** Corners in CSS order: top-left, top-right, bottom-right, bottom-left. */
export type Corners = [number, number, number, number];
export type Unit = 'px' | '%';

export const CORNER_NAMES = ['Top left', 'Top right', 'Bottom right', 'Bottom left'] as const;

export function validate(h: Corners, v: Corners | null, unit: Unit): string | null {
  const all = v ? [...h, ...v] : h;
  if (!all.every(Number.isFinite)) return 'Fill in every corner.';
  if (all.some((x) => x < 0)) return "A radius can't be negative.";
  if (unit === '%' && all.some((x) => x > 100)) return 'Percentages go up to 100%.';
  if (unit === 'px' && all.some((x) => x > 10000)) return 'Keep radii at or below 10,000 px.';
  return null;
}

/** Shortest list of 1–4 values that CSS expands back to the same four corners. */
export function shorten(v: string[]): string[] {
  const [a, b, c, d] = v;
  if (b !== d) return [a, b, c, d];
  if (a !== c) return [a, b, c];
  return a === b ? [a] : [a, b];
}

const val = (x: number, unit: Unit) => (x === 0 ? '0' : `${num(x)}${unit}`);

/** The `border-radius` value, with "horizontal / vertical" radii when any corner is elliptical. */
export function radiusValue(h: Corners, v: Corners | null, unit: Unit): string {
  const hs = h.map((x) => val(x, unit));
  const vs = v?.map((x) => val(x, unit));
  const out = shorten(hs).join(' ');
  return vs && vs.some((x, i) => x !== hs[i]) ? `${out} / ${shorten(vs).join(' ')}` : out;
}
