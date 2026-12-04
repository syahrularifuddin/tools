// Waveform image as an SVG string, built from per-column min/max peaks (see audio-editor `peaks`).

export type Style = 'bars' | 'wave' | 'line';

export interface WaveOpts {
  width: number; height: number; style: Style;
  /** Bar width and gap in px (bars only). */
  bar: number; gap: number;
  color: string;
  /** null = transparent */
  background: string | null;
  /** Scale so the loudest peak fills the height. */
  normalize: boolean;
}

export const LIMITS = { width: [50, 4000], height: [20, 1000], bar: [1, 40], gap: [0, 40] } as const;

const HEX = /^#[0-9a-f]{6}$/i;
/** Only #rrggbb gets into the SVG (state can come from a link fragment). */
export const safeColor = (c: string, fallback: string) => (HEX.test(c) ? c.toLowerCase() : fallback);

export function validate(o: Pick<WaveOpts, 'width' | 'height' | 'bar' | 'gap'>): string | null {
  for (const k of ['width', 'height', 'bar', 'gap'] as const) {
    const [lo, hi] = LIMITS[k];
    if (!Number.isInteger(o[k]) || o[k] < lo || o[k] > hi) return `${k[0].toUpperCase()}${k.slice(1)} must be a whole number from ${lo} to ${hi}.`;
  }
  return null;
}

/** How many peak columns the style needs. */
export const columns = (o: Pick<WaveOpts, 'style' | 'width' | 'bar' | 'gap'>) =>
  o.style === 'bars' ? Math.max(1, Math.floor((o.width + o.gap) / (o.bar + o.gap))) : Math.max(1, Math.round(o.width));

const r2 = (n: number) => Math.round(n * 100) / 100;

export function waveformSvg(p: Float32Array, o: WaveOpts): string {
  const W = o.width, H = o.height, cols = p.length / 2, mid = H / 2;
  let top = 0;
  for (let i = 0; i < p.length; i++) top = Math.max(top, Math.abs(p[i]));
  const k = o.normalize && top > 0 ? 1 / top : 1;
  const amp = (v: number) => Math.max(-1, Math.min(1, v * k));
  const color = safeColor(o.color, '#1d5cf0');
  let body = '';
  if (o.style === 'bars') {
    const rects: string[] = [];
    for (let i = 0; i < cols; i++) {
      const h = Math.max(1, Math.max(Math.abs(amp(p[i * 2])), Math.abs(amp(p[i * 2 + 1]))) * H);
      rects.push(`<rect x="${r2(i * (o.bar + o.gap))}" y="${r2(mid - h / 2)}" width="${o.bar}" height="${r2(h)}" rx="${r2(Math.min(o.bar, h) / 2)}"/>`);
    }
    body = `<g fill="${color}">${rects.join('')}</g>`;
  } else {
    const x = (i: number) => r2(((i + 0.5) * W) / cols);
    const upper: string[] = [], lower: string[] = [];
    for (let i = 0; i < cols; i++) {
      upper.push(`${x(i)} ${r2(mid - Math.max(0.5, amp(p[i * 2 + 1]) * mid))}`);
      lower.push(`${x(i)} ${r2(mid - Math.min(-0.5, amp(p[i * 2]) * mid))}`);
    }
    const d = `M${upper.join('L')}L${lower.reverse().join('L')}Z`;
    body = o.style === 'wave' ? `<path d="${d}" fill="${color}"/>` : `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>`;
  }
  const bg = o.background ? `<rect width="${W}" height="${H}" fill="${safeColor(o.background, '#ffffff')}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${bg}${body}</svg>`;
}
