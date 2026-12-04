import { mix, toHex, type Rgba } from '../color-tools/logic';
import { firstError, px, type Decl } from '../css-pattern-generator/logic';

export type Shape = 'flat' | 'concave' | 'convex' | 'pressed';
export type Light = 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left';

export interface NeuInput {
  base: Rgba; size: number; radius: number; distance: number;
  /** 1–60: how far (percent) the shadows move towards black and white. */
  intensity: number; blur: number; shape: Shape; light: Light;
}

const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };
const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };
// Direction the dark shadow falls, and the gradient angle that lights the same corner.
const DIR: Record<Light, { x: number; y: number; deg: number }> = {
  'top-left': { x: 1, y: 1, deg: 145 },
  'top-right': { x: -1, y: 1, deg: 225 },
  'bottom-right': { x: -1, y: -1, deg: 315 },
  'bottom-left': { x: 1, y: -1, deg: 45 },
};

export function validateNeu(i: NeuInput): string | null {
  if (i.base.a < 1) return 'Use an opaque base colour: soft UI needs a solid surface.';
  return firstError([
    ['Size', i.size, 10, 600], ['Radius', i.radius, 0, 300], ['Distance', i.distance, 0, 100],
    ['Intensity', i.intensity, 1, 60], ['Blur', i.blur, 0, 200],
  ]);
}

export function neumorphism(i: NeuInput): { decls: Decl[]; dark: string; light: string } {
  const t = i.intensity / 100;
  const dark = toHex(mix(i.base, BLACK, t)), light = toHex(mix(i.base, WHITE, t));
  const d = DIR[i.light], dist = i.distance, b = px(i.blur);
  const inset = i.shape === 'pressed' ? 'inset ' : '';
  const shadow = `${inset}${px(d.x * dist)} ${px(d.y * dist)} ${b} ${dark}, ${inset}${px(-d.x * dist)} ${px(-d.y * dist)} ${b} ${light}`;
  const hex = toHex(i.base);
  const soft = (x: Rgba, k: number) => toHex(mix(i.base, x, k));
  const background = i.shape === 'concave' ? `linear-gradient(${d.deg}deg, ${soft(BLACK, 0.07)}, ${soft(WHITE, 0.07)})`
    : i.shape === 'convex' ? `linear-gradient(${d.deg}deg, ${soft(WHITE, 0.07)}, ${soft(BLACK, 0.07)})` : hex;
  return {
    dark, light,
    decls: [
      ['border-radius', px(Math.min(i.radius, i.size / 2))],
      ['background', background],
      ['box-shadow', shadow],
    ],
  };
}
