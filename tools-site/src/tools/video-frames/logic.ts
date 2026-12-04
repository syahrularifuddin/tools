// Pure helpers for frame grabbing: which times to grab, and the layout of a contact sheet.
import { parseTime } from '../video-inspector/common';

export const MAX_FRAMES = 200;
export const MAX_SHEET_SIDE = 16_384;
export const MAX_SHEET_PIXELS = 100_000_000;

export type Pick = 'every' | 'count' | 'at';

/** The last moment that still has a picture (seeking exactly to the duration shows nothing in some browsers). */
const last = (duration: number) => Math.max(0, duration - 0.001);

/**
 * Times (seconds) to grab. `every`: 0, step, 2·step… ; `count`: n frames from the middles of n equal slices
 * (so the black first frame and the fade at the end are skipped); `at`: a typed list like "0:05, 12.5, 1:00".
 */
export function frameTimes(duration: number, pick: Pick, opt: { every?: number; count?: number; at?: string }): { times: number[]; capped: boolean } | { error: string } {
  if (!(duration > 0) || !Number.isFinite(duration)) return { error: 'Open a video first.' };
  if (pick === 'every') {
    const step = opt.every ?? NaN;
    if (!(step >= 0.04)) return { error: 'Interval: enter at least 0.04 seconds.' };
    const n = Math.floor(last(duration) / step + 1e-9) + 1;
    const times = Array.from({ length: Math.min(n, MAX_FRAMES) }, (_, i) => +(i * step).toFixed(6));
    return { times, capped: n > MAX_FRAMES };
  }
  if (pick === 'count') {
    const n = opt.count ?? NaN;
    if (!(Number.isInteger(n) && n >= 1 && n <= MAX_FRAMES)) return { error: `Number of frames: enter a whole number from 1 to ${MAX_FRAMES}.` };
    return { times: Array.from({ length: n }, (_, i) => +(((i + 0.5) * duration) / n).toFixed(6)), capped: false };
  }
  const parts = (opt.at ?? '').split(/[\s,;]+/).filter(Boolean);
  if (!parts.length) return { error: 'Times: enter one or more times, like 0:05, 12.5, 1:00.' };
  const times: number[] = [];
  for (const p of parts) {
    const t = parseTime(p);
    if (Number.isNaN(t)) return { error: `Times: “${p}” isn’t a time. Use seconds or m:ss.` };
    if (t > duration) return { error: `Times: ${p} is past the end of the video (${+duration.toFixed(2)} s).` };
    times.push(Math.min(t, last(duration)));
  }
  const uniq = [...new Set(times)].sort((a, b) => a - b);
  return { times: uniq.slice(0, MAX_FRAMES), capped: uniq.length > MAX_FRAMES };
}

/** "clip-007-12.50s.png" */
export function frameName(file: string, index: number, t: number, ext: string): string {
  const base = file.replace(/\.[^./\\]+$/, '') || 'video';
  return `${base}-${String(index + 1).padStart(3, '0')}-${t.toFixed(2)}s.${ext}`;
}

export interface Sheet { width: number; height: number; cols: number; rows: number; cellW: number; cellH: number; header: number; gap: number; cells: { x: number; y: number }[] }

/** Contact sheet: `n` thumbnails `thumbW` wide in `cols` columns, with an optional header band. */
export function sheetLayout(n: number, cols: number, srcW: number, srcH: number, thumbW: number, opt: { gap?: number; header?: number } = {}): Sheet | { error: string } {
  if (!(srcW > 0 && srcH > 0)) return { error: 'Open a video first.' };
  if (!(Number.isInteger(n) && n >= 1 && n <= MAX_FRAMES)) return { error: `Thumbnails: enter a whole number from 1 to ${MAX_FRAMES}.` };
  if (!(Number.isInteger(cols) && cols >= 1 && cols <= 20)) return { error: 'Columns: enter a whole number from 1 to 20.' };
  if (!(thumbW >= 32 && thumbW <= 1920)) return { error: 'Thumbnail width: enter 32 to 1920 pixels.' };
  const gap = opt.gap ?? 8, header = opt.header ?? 0;
  const c = Math.min(cols, n), rows = Math.ceil(n / c);
  const cellW = Math.round(thumbW), cellH = Math.max(1, Math.round((thumbW * srcH) / srcW));
  const width = c * cellW + (c + 1) * gap;
  const height = header + rows * cellH + (rows + 1) * gap;
  if (width > MAX_SHEET_SIDE || height > MAX_SHEET_SIDE || width * height > MAX_SHEET_PIXELS) return { error: `The sheet would be ${width} × ${height} pixels, too big for a browser canvas. Use fewer or smaller thumbnails.` };
  const cells = Array.from({ length: n }, (_, i) => ({ x: gap + (i % c) * (cellW + gap), y: header + gap + Math.floor(i / c) * (cellH + gap) }));
  return { width, height, cols: c, rows, cellW, cellH, header, gap, cells };
}
