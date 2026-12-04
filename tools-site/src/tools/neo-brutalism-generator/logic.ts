import { css, textOn, type Rgba } from '../color-tools/color';
import { cssBlock, firstError, px, type Decl } from '../css-pattern-generator/logic';

export interface BrutalInput {
  fill: Rgba; border: Rgba; shadow: Rgba;
  borderWidth: number; offsetX: number; offsetY: number; radius: number;
  element: 'card' | 'button';
}

export function validateBrutal(i: BrutalInput): string | null {
  if (i.fill.a < 1) return 'Use an opaque fill colour.';
  return firstError([
    ['Border width', i.borderWidth, 0, 20], ['Shadow X', i.offsetX, -40, 40], ['Shadow Y', i.offsetY, -40, 40], ['Radius', i.radius, 0, 100],
  ]);
}

export const brutalShadow = (i: BrutalInput) => `${px(i.offsetX)} ${px(i.offsetY)} 0 0 ${css(i.shadow)}`;

/** Base declarations. Text colour is black or white, whichever reads better on the fill. */
export function brutalDecls(i: BrutalInput): Decl[] {
  const d: Decl[] = [
    ['background', css(i.fill)],
    ['color', textOn(i.fill)],
    ['border', `${px(i.borderWidth)} solid ${css(i.border)}`],
    ['border-radius', px(i.radius)],
    ['box-shadow', brutalShadow(i)],
  ];
  if (i.element === 'button') d.push(['font-weight', '700'], ['cursor', 'pointer'], ['transition', 'transform 0.1s ease, box-shadow 0.1s ease']);
  return d;
}

/** Full CSS. Buttons press "into" their shadow on :active. */
export function brutalCss(i: BrutalInput): string {
  const sel = i.element === 'button' ? '.brutal-button' : '.brutal-card';
  let out = cssBlock(sel, i.element === 'card' ? [['padding', '24px'], ...brutalDecls(i)] : [['padding', '12px 24px'], ...brutalDecls(i)]);
  if (i.element === 'button') {
    out += '\n\n' + cssBlock(`${sel}:active`, [['transform', `translate(${px(i.offsetX)}, ${px(i.offsetY)})`], ['box-shadow', 'none']]);
    out += '\n\n' + cssBlock(`${sel}:focus-visible`, [['outline', `${px(Math.max(2, i.borderWidth))} solid ${css(i.border)}`], ['outline-offset', '3px']]);
  }
  return out;
}
