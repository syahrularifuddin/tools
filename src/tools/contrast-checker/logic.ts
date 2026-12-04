import { contrastRatio, over, type Rgba } from '../color-tools/color';
import { rgbToOklch, oklchToRgbInGamut } from '../color-tools/oklab';

export { contrastRatio };

export interface Check { id: string; label: string; need: number; pass: boolean }

/** WCAG 2.x success criteria 1.4.3 (AA), 1.4.6 (AAA) and 1.4.11 (non-text, AA). */
export function wcagChecks(ratio: number): Check[] {
  // WCAG compares the unrounded ratio: 4.499 fails 4.5.
  const c = (id: string, label: string, need: number) => ({ id, label, need, pass: ratio >= need });
  return [
    c('aa-normal', 'Normal text AA', 4.5),
    c('aaa-normal', 'Normal text AAA', 7),
    c('aa-large', 'Large text AA', 3),
    c('aaa-large', 'Large text AAA', 4.5),
    c('ui', 'UI components and graphics', 3),
  ];
}

/**
 * APCA lightness contrast Lc (APCA-W3 0.0.98G-4g constants). Positive for dark text on a light
 * background, negative for light on dark. Informational: it is not part of WCAG 2.
 */
export function apca(text: Rgba, bg: Rgba): number {
  const B = bg.a < 1 ? over(bg, { r: 255, g: 255, b: 255, a: 1 }) : bg;
  const T = text.a < 1 ? over(text, B) : text;
  const y = (c: Rgba) => {
    const v = 0.2126729 * (c.r / 255) ** 2.4 + 0.7151522 * (c.g / 255) ** 2.4 + 0.072175 * (c.b / 255) ** 2.4;
    return v > 0.022 ? v : v + (0.022 - v) ** 1.414;
  };
  const yt = y(T), yb = y(B);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) {
    const s = (yb ** 0.56 - yt ** 0.57) * 1.14;
    return s < 0.1 ? 0 : (s - 0.027) * 100;
  }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return s > -0.1 ? 0 : (s + 0.027) * 100;
}

/** Rough APCA reading guide for |Lc| (simplified from the APCA documentation). */
export function apcaUse(lc: number): string {
  const v = Math.abs(lc);
  if (v >= 90) return 'Fine for body text at any common size';
  if (v >= 75) return 'Body text from about 18 px (or 14 px bold)';
  if (v >= 60) return 'Larger content text, about 24 px (or 16 px bold)';
  if (v >= 45) return 'Headlines and large text, about 36 px (or 24 px bold)';
  if (v >= 30) return 'Placeholder, disabled text and large spot text only';
  if (v >= 15) return 'Non-text elements such as dividers only';
  return 'Too low for text';
}

/**
 * The closest text colour (same OKLCH hue and chroma, lightness moved as little as possible)
 * that reaches `target` against `bg`. Null if neither direction gets there.
 */
export function suggest(text: Rgba, bg: Rgba, target: number): Rgba | null {
  if (contrastRatio(text, bg) >= target) return text;
  const o = rgbToOklch(text);
  for (let step = 1; step <= 200; step++) {
    for (const dir of [-1, 1]) {
      const l = o.l + dir * step * 0.005;
      if (l < 0 || l > 1) continue;
      const c = oklchToRgbInGamut({ ...o, l });
      const r = { r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b), a: 1 };
      if (contrastRatio(r, bg) >= target) return r;
    }
  }
  return null;
}
