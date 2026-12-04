// Background images built from three layers: a fill (solid or gradient), an optional repeating
// pattern, and optional film grain. Pure helpers here; the canvas drawing is in Tool.svelte.

export const SIZES = [
  { id: '1920x1080', label: 'Desktop Full HD · 1920 × 1080' },
  { id: '2560x1440', label: 'Desktop QHD · 2560 × 1440' },
  { id: '3840x2160', label: 'Desktop 4K · 3840 × 2160' },
  { id: '1440x900', label: 'Laptop · 1440 × 900' },
  { id: '1170x2532', label: 'Phone (tall) · 1170 × 2532' },
  { id: '1080x1920', label: 'Phone / story · 1080 × 1920' },
  { id: '1080x1080', label: 'Square · 1080 × 1080' },
  { id: '1200x630', label: 'Link preview · 1200 × 630' },
  { id: '512x512', label: 'Tile · 512 × 512' },
  { id: 'custom', label: 'Custom size' },
];

export const MAX_SIDE = 8192;
export const MAX_PIXELS = 40_000_000;

export function resolveSize(id: string, cw: number, ch: number): { w: number; h: number } | { error: string } {
  const m = /^(\d+)x(\d+)$/.exec(id);
  const [w, h] = m ? [Number(m[1]), Number(m[2])] : [cw, ch];
  if (!Number.isInteger(w) || !Number.isInteger(h)) return { error: 'Width and height must be whole pixels.' };
  if (w < 1 || h < 1 || w > MAX_SIDE || h > MAX_SIDE) return { error: `Width and height must be between 1 and ${MAX_SIDE} px.` };
  if (w * h > MAX_PIXELS) return { error: 'That is more than 40 megapixels, too big to draw in a browser tab.' };
  return { w, h };
}

export type Shape =
  | { type: 'rect'; x: number; y: number; w: number; h: number }
  | { type: 'circle'; cx: number; cy: number; r: number }
  | { type: 'poly'; points: number[] }
  | { type: 'line'; points: number[]; width: number };

export const PATTERNS = [
  { value: 'none', label: 'None' }, { value: 'dots', label: 'Dots' }, { value: 'grid', label: 'Grid' },
  { value: 'stripes', label: 'Stripes' }, { value: 'diagonal', label: 'Diagonal stripes' }, { value: 'checks', label: 'Checkerboard' },
  { value: 'zigzag', label: 'Zigzag' }, { value: 'plus', label: 'Plus signs' },
];

/**
 * One seamless tile of a pattern. `cell` is the repeat size in px, `weight` the share of the cell
 * the marks take (0.02–0.95). Shapes may cross the tile edge; the canvas clips them.
 */
export function patternTile(kind: string, cell: number, weight: number): { size: number; shapes: Shape[] } {
  const c = cell, t = Math.max(1, Math.min(0.95, weight) * c);
  switch (kind) {
    case 'dots': return { size: c, shapes: [{ type: 'circle', cx: c / 2, cy: c / 2, r: t / 2 }] };
    case 'grid': return { size: c, shapes: [{ type: 'rect', x: 0, y: 0, w: c, h: t / 4 }, { type: 'rect', x: 0, y: 0, w: t / 4, h: c }] };
    case 'stripes': return { size: c, shapes: [{ type: 'rect', x: 0, y: 0, w: t, h: c }] };
    case 'diagonal': return { size: c, shapes: [
      // Band where (x + y) mod c < t, split at the tile edge into a corner triangle and a strip.
      { type: 'poly', points: [0, 0, t, 0, 0, t] },
      { type: 'poly', points: [0, c, c, 0, c, t, t, c] },
    ] };
    case 'checks': return { size: c * 2, shapes: [{ type: 'rect', x: 0, y: 0, w: c, h: c }, { type: 'rect', x: c, y: c, w: c, h: c }] };
    case 'zigzag': return { size: c, shapes: [{ type: 'line', points: [-c / 2, c * 0.25, 0, c * 0.75, c / 2, c * 0.25, c, c * 0.75, c * 1.5, c * 0.25], width: t / 3 }] };
    case 'plus': {
      const arm = c * 0.6, bar = t / 3;
      return { size: c, shapes: [
        { type: 'rect', x: (c - arm) / 2, y: (c - bar) / 2, w: arm, h: bar },
        { type: 'rect', x: (c - bar) / 2, y: (c - arm) / 2, w: bar, h: arm },
      ] };
    }
    default: return { size: c, shapes: [] };
  }
}

/** Small, fast, seedable PRNG (mulberry32). Textures are reproducible from their seed; not for secrets. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Add film grain in place: each grain×grain block is shifted by a random amount in ±strength
 * (0–100 → up to ±64 levels). Mono grain shifts R, G and B together. Alpha is untouched.
 */
export function addGrain(px: Uint8ClampedArray, w: number, h: number, o: { strength: number; mono: boolean; grain: number; seed: number }): void {
  const amp = (Math.max(0, Math.min(100, o.strength)) / 100) * 64 * 2;
  if (!amp) return;
  const g = Math.max(1, Math.min(8, Math.round(o.grain)));
  const rnd = mulberry32(o.seed);
  const bw = Math.ceil(w / g);
  const row = new Float32Array(bw * 3);
  for (let by = 0; by < h; by += g) {
    for (let i = 0; i < bw; i++) {
      const d = (rnd() - 0.5) * amp;
      row[i * 3] = d;
      row[i * 3 + 1] = o.mono ? d : (rnd() - 0.5) * amp;
      row[i * 3 + 2] = o.mono ? d : (rnd() - 0.5) * amp;
    }
    for (let y = by; y < Math.min(h, by + g); y++) {
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4, b = ((x / g) | 0) * 3;
        px[p] += row[b]; px[p + 1] += row[b + 1]; px[p + 2] += row[b + 2];
      }
    }
  }
}

export const fileName = (prefix: string, w: number, h: number, ext: string) => `${prefix}-${w}x${h}.${ext}`;
