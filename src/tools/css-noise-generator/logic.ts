import { css, type Rgba } from '../color-tools/color';
import { firstError, px, type Decl } from '../css-pattern-generator/logic';

export type NoiseType = 'fractalNoise' | 'turbulence';
export const BLENDS = ['normal', 'overlay', 'soft-light', 'multiply', 'screen'] as const;
export type Blend = (typeof BLENDS)[number];

export interface NoiseInput {
  base: Rgba; type: NoiseType; frequency: number; octaves: number;
  /** Noise layer opacity, 0–100. */
  opacity: number; tile: number; mono: boolean; blend: Blend;
}

export function validateNoise(i: NoiseInput): string | null {
  const e = firstError([
    ['Base frequency', i.frequency, 0.01, 2], ['Octaves', i.octaves, 1, 8], ['Opacity', i.opacity, 0, 100], ['Tile size', i.tile, 16, 1000],
  ]);
  if (e) return e;
  return Number.isInteger(i.octaves) ? null : 'Octaves must be a whole number.';
}

const n3 = (x: number) => String(Math.round(x * 1000) / 1000);

/** The noise tile as standalone SVG (an feTurbulence filter painted over a rectangle). */
export function noiseSvg(i: NoiseInput): string {
  const t = Math.round(i.tile);
  const gray = i.mono ? `<feColorMatrix type='saturate' values='0'/>` : '';
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${t}' height='${t}'>` +
    `<filter id='n'><feTurbulence type='${i.type}' baseFrequency='${n3(i.frequency)}' numOctaves='${i.octaves}' stitchTiles='stitch'/>${gray}</filter>` +
    `<rect width='100%' height='100%' filter='url(#n)' opacity='${n3(i.opacity / 100)}'/></svg>`;
}

/** data: URI for CSS url(); encodeURIComponent keeps quotes and parentheses, which are safe inside url("…"). */
export const noiseDataUri = (i: NoiseInput) => `data:image/svg+xml,${encodeURIComponent(noiseSvg(i))}`;

export function noiseDecls(i: NoiseInput): Decl[] {
  const d: Decl[] = [
    ['background-color', css(i.base)],
    ['background-image', `url("${noiseDataUri(i)}")`],
    ['background-size', `${px(i.tile)} ${px(i.tile)}`],
  ];
  if (i.blend !== 'normal') d.push(['background-blend-mode', i.blend]);
  return d;
}
