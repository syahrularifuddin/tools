import { css, type Rgba } from '../color-tools/color';

// Small CSS helpers shared by the generator tools in this batch (neumorphism, neo-brutalism, button, blob, noise).
export type Decl = [prop: string, value: string];
/** A rule block, two-space indented. */
export const cssBlock = (selector: string, decls: Decl[]) => `${selector} {\n${decls.map(([p, v]) => `  ${p}: ${v};`).join('\n')}\n}`;
/** The same declarations as an inline style attribute (previews). */
export const styleAttr = (decls: Decl[]) => decls.map(([p, v]) => `${p}: ${v}`).join('; ');
/** Round to 2 decimals for px output, no "-0". */
export const px = (n: number) => { const v = Math.round(n * 100) / 100; return `${Object.is(v, -0) ? 0 : v}px`; };

/** First failing range check as a message, or null. Each check: [label, value, min, max]. */
export function firstError(checks: [string, number, number, number][]): string | null {
  for (const [label, v, min, max] of checks) {
    if (!Number.isFinite(v)) return `${label}: enter a number.`;
    if (v < min || v > max) return `${label} must be between ${min} and ${max}.`;
  }
  return null;
}

export type PatternId = 'diagonal' | 'stripes-h' | 'stripes-v' | 'dots' | 'grid' | 'checker' | 'zigzag';
export const PATTERNS: { value: PatternId; label: string; weight: boolean }[] = [
  { value: 'diagonal', label: 'Diagonal stripes', weight: true },
  { value: 'stripes-h', label: 'Horizontal stripes', weight: true },
  { value: 'stripes-v', label: 'Vertical stripes', weight: true },
  { value: 'dots', label: 'Polka dots', weight: true },
  { value: 'grid', label: 'Grid lines', weight: true },
  { value: 'checker', label: 'Checkerboard', weight: false },
  { value: 'zigzag', label: 'Zigzag', weight: false },
];

export interface PatternInput { pattern: PatternId; bg: Rgba; fg: Rgba; size: number; weight: number }

export const validatePattern = (i: PatternInput) =>
  firstError([['Size', i.size, 4, 400], ['Weight', i.weight, 5, 95]]);

/** Declarations for a pure-CSS background pattern. `weight` is the foreground share in percent. */
export function pattern({ pattern: p, bg, fg, size: s, weight }: PatternInput): Decl[] {
  const A = css(bg), B = css(fg), w = (s * weight) / 100;
  const stripes = (deg: number): Decl[] => [['background', `repeating-linear-gradient(${deg}deg, ${B} 0 ${px(w)}, ${A} ${px(w)} ${px(s)})`]];
  switch (p) {
    case 'diagonal': return stripes(45);
    case 'stripes-h': return stripes(0);
    case 'stripes-v': return stripes(90);
    case 'dots': {
      const r = w / 2;
      return [
        ['background-color', A],
        ['background-image', `radial-gradient(circle, ${B} ${px(r)}, transparent ${px(r + 0.5)})`],
        ['background-size', `${px(s)} ${px(s)}`],
      ];
    }
    case 'grid': {
      const line = Math.max(1, (s * weight) / 100 / 5);
      return [
        ['background-color', A],
        ['background-image', `linear-gradient(${B} ${px(line)}, transparent ${px(line)}), linear-gradient(90deg, ${B} ${px(line)}, transparent ${px(line)})`],
        ['background-size', `${px(s)} ${px(s)}`],
      ];
    }
    case 'checker':
      return [
        ['background', `conic-gradient(${B} 25%, ${A} 0 50%, ${B} 0 75%, ${A} 0)`],
        ['background-size', `${px(s)} ${px(s)}`],
      ];
    case 'zigzag': {
      const h = px(-s / 2);
      return [
        ['background-color', A],
        ['background-image', [135, 225, 315, 45].map((d) => `linear-gradient(${d}deg, ${B} 25%, transparent 25%)`).join(', ')],
        ['background-position', `${h} 0, ${h} 0, 0 0, 0 0`],
        ['background-size', `${px(s)} ${px(s)}`],
      ];
    }
  }
}
