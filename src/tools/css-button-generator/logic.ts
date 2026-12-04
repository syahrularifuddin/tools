import { contrastRatio, css, over, type Rgba } from '../color-tools/color';
import { cssBlock, firstError, px, type Decl } from '../css-pattern-generator/logic';

export type ShadowKind = 'none' | 'soft' | 'raised';
export interface ButtonInput {
  className: string;
  bg: Rgba; text: Rgba; hoverBg: Rgba; activeBg: Rgba; border: Rgba; ring: Rgba;
  padX: number; padY: number; radius: number; borderWidth: number; fontSize: number; fontWeight: number;
  shadow: ShadowKind;
}

export const SHADOWS: Record<ShadowKind, string> = {
  none: 'none',
  soft: '0 1px 2px rgba(0, 0, 0, 0.12), 0 2px 6px rgba(0, 0, 0, 0.08)',
  raised: '0 4px 10px rgba(0, 0, 0, 0.18), 0 1px 3px rgba(0, 0, 0, 0.12)',
};

export function validateButton(i: ButtonInput): string | null {
  if (!/^-?[_a-zA-Z][_a-zA-Z0-9-]*$/.test(i.className)) return 'Class name: start with a letter, then letters, digits, - or _.';
  return firstError([
    ['Horizontal padding', i.padX, 0, 100], ['Vertical padding', i.padY, 0, 60], ['Radius', i.radius, 0, 999],
    ['Border width', i.borderWidth, 0, 12], ['Font size', i.fontSize, 8, 48], ['Font weight', i.fontWeight, 100, 900],
  ]);
}

/** Declarations for the resting state. */
export function baseDecls(i: ButtonInput): Decl[] {
  return [
    ['display', 'inline-flex'], ['align-items', 'center'], ['justify-content', 'center'],
    ['padding', `${px(i.padY)} ${px(i.padX)}`],
    ['font-size', px(i.fontSize)], ['font-weight', String(Math.round(i.fontWeight))], ['line-height', '1.2'],
    ['color', css(i.text)], ['background', css(i.bg)],
    ['border', i.borderWidth > 0 ? `${px(i.borderWidth)} solid ${css(i.border)}` : '0'],
    ['border-radius', px(i.radius)],
    ['box-shadow', SHADOWS[i.shadow]],
    ['cursor', 'pointer'],
    ['transition', 'background-color 0.15s ease, transform 0.1s ease'],
  ];
}

export function buttonCss(i: ButtonInput): string {
  const sel = '.' + i.className;
  return [
    cssBlock(sel, baseDecls(i)),
    cssBlock(`${sel}:hover`, [['background', css(i.hoverBg)]]),
    cssBlock(`${sel}:active`, [['background', css(i.activeBg)], ['transform', 'translateY(1px)']]),
    cssBlock(`${sel}:focus-visible`, [['outline', `3px solid ${css(i.ring)}`], ['outline-offset', '2px']]),
  ].join('\n\n');
}

/** WCAG contrast of the text against each state's background (translucent fills over white). */
export function stateContrast(i: ButtonInput): { state: string; ratio: number }[] {
  const white: Rgba = { r: 255, g: 255, b: 255, a: 1 };
  return [['Normal', i.bg], ['Hover', i.hoverBg], ['Active', i.activeBg]].map(([state, bg]) => ({
    state: state as string,
    ratio: contrastRatio(i.text, over(bg as Rgba, white)),
  }));
}
