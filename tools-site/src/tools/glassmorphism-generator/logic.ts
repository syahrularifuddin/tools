import { css, num, withAlpha, type Rgba } from '../color-tools/color';

export interface Glass {
  tint: Rgba | null;
  /** Fill opacity, 0–100 %. */
  opacity: number;
  blur: number;
  /** Backdrop saturation, 100 % = unchanged. */
  saturation: number;
  /** Border opacity (same tint), 0–100 %; 0 = no border. */
  border: number;
  radius: number;
  shadow: boolean;
}

/** Colourful backdrops for the preview, drawn with CSS only. */
export const BACKDROPS: Record<string, { label: string; image: string }> = {
  sunset: { label: 'Sunset', image: 'radial-gradient(circle at 22% 28%, #ff6b9d 0 17%, transparent 17.5%), radial-gradient(circle at 78% 72%, #ffb347 0 21%, transparent 21.5%), linear-gradient(135deg, #7f5af0, #ff8a65)' },
  ocean: { label: 'Ocean', image: 'radial-gradient(circle at 25% 70%, #22d3ee 0 19%, transparent 19.5%), radial-gradient(circle at 75% 25%, #34d399 0 16%, transparent 16.5%), linear-gradient(160deg, #1e3a8a, #0ea5e9)' },
  candy: { label: 'Candy', image: 'radial-gradient(circle at 70% 30%, #f472b6 0 20%, transparent 20.5%), radial-gradient(circle at 28% 75%, #a78bfa 0 18%, transparent 18.5%), linear-gradient(45deg, #fde68a, #fca5a5)' },
};

export function validate(g: Glass): string | null {
  if (!g.tint) return 'The glass colour is not a valid colour.';
  const checks: [number, number, number, string][] = [
    [g.opacity, 0, 100, 'Fill opacity'], [g.blur, 0, 200, 'Blur'], [g.saturation, 0, 400, 'Saturation'],
    [g.border, 0, 100, 'Border opacity'], [g.radius, 0, 500, 'Corner radius'],
  ];
  for (const [v, lo, hi, name] of checks) {
    if (!Number.isFinite(v) || v < lo || v > hi) return `${name} must be between ${lo} and ${hi}.`;
  }
  return null;
}

export function glassStyles(g: Glass) {
  const tint = g.tint!;
  const filter = `blur(${num(g.blur)}px)` + (g.saturation === 100 ? '' : ` saturate(${num(g.saturation)}%)`);
  return {
    background: css(withAlpha(tint, g.opacity / 100)),
    filter,
    border: g.border > 0 ? `1px solid ${css(withAlpha(tint, g.border / 100))}` : 'none',
    radius: g.radius === 0 ? '0' : `${num(g.radius)}px`,
    shadow: g.shadow ? '0 8px 32px rgba(0, 0, 0, 0.18)' : 'none',
  };
}

/** Paste-ready declarations; the -webkit- line is for Safari before 18. */
export function glassCode(g: Glass): string {
  const st = glassStyles(g);
  return [
    `background: ${st.background};`,
    `backdrop-filter: ${st.filter};`,
    `-webkit-backdrop-filter: ${st.filter};`,
    st.border !== 'none' ? `border: ${st.border};` : '',
    `border-radius: ${st.radius};`,
    g.shadow ? `box-shadow: ${st.shadow};` : '',
  ].filter(Boolean).join('\n');
}
