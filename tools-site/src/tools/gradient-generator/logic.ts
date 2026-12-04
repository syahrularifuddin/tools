import { css, num, type Rgba } from '../color-tools/logic';

export type Kind = 'linear' | 'radial' | 'conic';
export interface Stop { color: Rgba | null; pos: number }
export interface Gradient { kind: Kind; angle: number; shape: 'circle' | 'ellipse'; x: number; y: number; stops: Stop[] }

export const MAX_STOPS = 10;

export function validate(g: Gradient): string | null {
  if (g.stops.length < 2) return 'Add at least two colour stops.';
  const bad = g.stops.findIndex((s) => !s.color);
  if (bad >= 0) return `Stop ${bad + 1} needs a valid colour.`;
  if (g.stops.some((s) => !Number.isFinite(s.pos) || s.pos < 0 || s.pos > 100)) return 'Stop positions must be between 0 and 100%.';
  if (g.kind !== 'radial' && !Number.isFinite(g.angle)) return 'Enter an angle in degrees.';
  if (g.kind !== 'linear' && ![g.x, g.y].every((v) => Number.isFinite(v) && v >= 0 && v <= 100)) return 'The centre must be between 0 and 100%.';
  return null;
}

const deg = (a: number) => `${num(((a % 360) + 360) % 360)}deg`;

/** The CSS gradient function, stops sorted by position. Call only when validate() returned null. */
export function gradientCss(g: Gradient): string {
  const stops = [...g.stops].sort((a, b) => a.pos - b.pos).map((s) => `${css(s.color!)} ${num(s.pos)}%`).join(', ');
  const at = `at ${num(g.x)}% ${num(g.y)}%`;
  const head = g.kind === 'linear' ? deg(g.angle) : g.kind === 'radial' ? `${g.shape} ${at}` : `from ${deg(g.angle)} ${at}`;
  return `${g.kind}-gradient(${head}, ${stops})`;
}

/** Declarations to paste, with a solid fallback for very old browsers. */
export function gradientCode(g: Gradient): string {
  return `background: ${css(g.stops[0].color!)};\nbackground: ${gradientCss(g)};`;
}
