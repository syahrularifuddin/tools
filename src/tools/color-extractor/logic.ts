// Dominant colours by k-means clustering, and palette code in a few formats.
import { prng, type Img, type RGB } from '../image-effects/ops';

export interface Swatch { rgb: RGB; count: number; share: number }

/** Opaque pixels (alpha ≥ 128) as flat RGB triples. */
export function opaquePixels(a: Img): Float32Array {
  const out = new Float32Array(a.width * a.height * 3);
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (a.data[i + 3] < 128) continue;
    out[n++] = a.data[i]; out[n++] = a.data[i + 1]; out[n++] = a.data[i + 2];
  }
  return out.subarray(0, n);
}

const d2 = (px: Float32Array, i: number, c: number[]) => {
  const r = px[i * 3] - c[0], g = px[i * 3 + 1] - c[1], b = px[i * 3 + 2] - c[2];
  return r * r + g * g + b * b;
};

/**
 * k-means in RGB with k-means++ seeding (fixed seed, so the same image gives the same palette).
 * Fewer than k colours come back when the image has fewer distinct colours. Sorted by share.
 */
export function kmeans(px: Float32Array, k: number, { seed = 1, iterations = 30 } = {}): Swatch[] {
  const n = px.length / 3;
  if (!n) return [];
  const rnd = prng(seed);
  const pick = (i: number) => [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]];
  const cents: number[][] = [pick(Math.floor(rnd() * n))];
  const dist = new Float64Array(n).fill(Infinity);
  while (cents.length < Math.max(1, Math.round(k))) {
    const last = cents[cents.length - 1];
    let total = 0;
    for (let i = 0; i < n; i++) { dist[i] = Math.min(dist[i], d2(px, i, last)); total += dist[i]; }
    if (total === 0) break; // every pixel already sits on a centre
    let t = rnd() * total, i = 0;
    while (i < n - 1 && (t -= dist[i]) > 0) i++;
    while (dist[i] === 0) i = (i + 1) % n; // never pick a pixel that is already a centre
    cents.push(pick(i));
  }
  const label = new Int32Array(n).fill(-1);
  const count = new Array(cents.length).fill(0);
  for (let it = 0; it < iterations; it++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < cents.length; c++) { const d = d2(px, i, cents[c]); if (d < bd) { bd = d; best = c; } }
      if (label[i] !== best) { label[i] = best; moved = true; }
    }
    if (!moved) break;
    const sum = cents.map(() => [0, 0, 0]);
    count.fill(0);
    for (let i = 0; i < n; i++) { const c = label[i]; count[c]++; sum[c][0] += px[i * 3]; sum[c][1] += px[i * 3 + 1]; sum[c][2] += px[i * 3 + 2]; }
    for (let c = 0; c < cents.length; c++) if (count[c]) cents[c] = sum[c].map((v) => v / count[c]);
  }
  count.fill(0);
  for (let i = 0; i < n; i++) count[label[i]]++;
  return cents
    .map((c, i) => ({ rgb: c.map((v) => Math.round(v)) as RGB, count: count[i], share: count[i] / n }))
    .filter((s) => s.count > 0)
    .sort((x, y) => y.count - x.count);
}

export type CodeFormat = 'css' | 'scss' | 'tailwind' | 'json' | 'hex';

/** "My Brand!" → "my-brand"; falls back to "color". */
export const slugName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'color';

export function paletteCode(hexes: string[], format: CodeFormat, name = 'color'): string {
  const p = slugName(name);
  const vars = (pre: string) => hexes.map((h, i) => `${pre}${p}-${i + 1}: ${h};`);
  switch (format) {
    case 'css': return [':root {', ...vars('  --'), '}'].join('\n');
    case 'scss': return vars('$').join('\n');
    case 'tailwind': return ['@theme {', ...vars('  --color-').map((l) => l.replace(`--color-color-`, '--color-')), '}'].join('\n');
    case 'json': return JSON.stringify(hexes, null, 2);
    default: return hexes.join('\n');
  }
}
