// Draws the background on a canvas: fill, pattern, grain. Loaded after the page, so the first paint ships only the form.
import { parseNum } from '../../lib/num';
import { gradientLine } from '../social-image-maker/looks';
import { patternTile, addGrain } from './logic';
import { makeCanvas } from '../../lib/files';
export { canvasToBlob, downloadFiles, fmtBytes } from '../../lib/files';

/** The tool's settings the drawing reads (strings as typed in the form). */
export interface Style {
  fill: string; c1: string; c2: string; c3: string; three: boolean; angle: string;
  pattern: string; pfg: string; palpha: string; cell: string; weight: string;
  grain: string; mono: boolean; grainSize: string; seed: string;
}

const clamp = (v: string, lo: number, hi: number, d: number) => { const n = parseNum(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

export function drawBackground(c: HTMLCanvasElement, { w, h }: { w: number; h: number }, s: Style): void {
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const stops = s.three ? [s.c1, s.c2, s.c3] : [s.c1, s.c2];
  if (s.fill === 'solid') ctx.fillStyle = s.c1;
  else {
    const angle = clamp(s.angle, -3600, 3600, 135);
    const g = s.fill === 'radial' ? ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2)
      : s.fill === 'conic' ? ctx.createConicGradient(((angle - 90) * Math.PI) / 180, w / 2, h / 2)
      : (({ x0, y0, x1, y1 }) => ctx.createLinearGradient(x0, y0, x1, y1))(gradientLine(w, h, angle));
    // A conic gradient wraps around, so repeat the first colour at the end to avoid a seam.
    const list = s.fill === 'conic' ? [...stops, stops[0]] : stops;
    list.forEach((col, i) => g.addColorStop(i / (list.length - 1), col));
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, w, h);

  if (s.pattern !== 'none') {
    const tile = patternTile(s.pattern, clamp(s.cell, 4, 1000, 48), clamp(s.weight, 2, 95, 20) / 100);
    const { canvas: tc, ctx: tx } = makeCanvas(tile.size, tile.size);
    tx.fillStyle = tx.strokeStyle = s.pfg;
    for (const sh of tile.shapes) {
      tx.beginPath();
      if (sh.type === 'rect') tx.rect(sh.x, sh.y, sh.w, sh.h);
      else if (sh.type === 'circle') tx.arc(sh.cx, sh.cy, sh.r, 0, Math.PI * 2);
      else { tx.moveTo(sh.points[0], sh.points[1]); for (let i = 2; i < sh.points.length; i += 2) tx.lineTo(sh.points[i], sh.points[i + 1]); }
      if (sh.type === 'line') { tx.lineWidth = sh.width; tx.lineJoin = 'round'; tx.stroke(); } else tx.fill();
    }
    ctx.globalAlpha = clamp(s.palpha, 0, 100, 25) / 100;
    ctx.fillStyle = ctx.createPattern(tc, 'repeat')!;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  const strength = clamp(s.grain, 0, 100, 0);
  if (strength > 0) {
    // ponytail: grain runs on the main thread (~50 ms at 4K); move to a worker if bigger sizes are allowed.
    const img = ctx.getImageData(0, 0, w, h);
    addGrain(img.data, w, h, { strength, mono: s.mono, grain: clamp(s.grainSize, 1, 8, 1), seed: Math.trunc(clamp(s.seed, 0, 2 ** 31, 1)) });
    ctx.putImageData(img, 0, 0);
  }
}
