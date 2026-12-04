// Pure planning for video → GIF: which frames, what size, what delay. GIF delays are whole centiseconds.
import { parseTime } from '../video-inspector/common';

export const MAX_SECONDS = 20;
export const MAX_FPS = 25;
export const MAX_WIDTH = 800;
export const MAX_FRAMES = 300;

export interface GifPlan { start: number; end: number; times: number[]; w: number; h: number; delayMs: number; realFps: number; notes: string[] }

/** GIF frame delay for a frame rate: rounded to whole centiseconds (10 ms steps). */
export const gifDelay = (fps: number) => Math.max(2, Math.round(100 / fps)) * 10;

export function gifPlan(i: { duration: number; srcW: number; srcH: number; start: string; length: number; fps: number; width: number }): GifPlan | { error: string } {
  if (!(i.duration > 0 && i.srcW > 0 && i.srcH > 0)) return { error: 'Open a video first.' };
  const start = i.start.trim() ? parseTime(i.start) : 0;
  if (Number.isNaN(start)) return { error: 'Start: enter a time like 5, 1:30 or 0:01:02.5.' };
  if (start >= i.duration) return { error: `Start is past the end of the video (${+i.duration.toFixed(2)} s).` };
  if (!(i.length > 0)) return { error: 'Length: enter the number of seconds to turn into a GIF.' };
  if (i.length > MAX_SECONDS) return { error: `Length: GIFs are limited to ${MAX_SECONDS} seconds (they get very large).` };
  if (!(Number.isInteger(i.fps) && i.fps >= 1 && i.fps <= MAX_FPS)) return { error: `Frame rate: enter a whole number from 1 to ${MAX_FPS}.` };
  if (!(i.width >= 32 && i.width <= MAX_WIDTH)) return { error: `Width: enter 32 to ${MAX_WIDTH} pixels.` };
  const notes: string[] = [];
  const end = Math.min(i.duration, start + i.length);
  if (end < start + i.length - 1e-6) notes.push(`stops at the end of the video (${+(end - start).toFixed(2)} s)`);
  const w = Math.round(Math.min(i.width, i.srcW));
  if (w < i.width) notes.push(`${w} px wide, the video’s own width`);
  const h = Math.max(1, Math.round((w * i.srcH) / i.srcW));
  const delayMs = gifDelay(i.fps);
  const step = delayMs / 1000; // sample at the rate the GIF will really play
  const n = Math.max(1, Math.floor((end - start) / step - 1e-9) + 1);
  if (n > MAX_FRAMES) return { error: `That’s ${n} frames; the limit is ${MAX_FRAMES}. Lower the frame rate or the length.` };
  const last = Math.max(0, i.duration - 0.001);
  const times = Array.from({ length: n }, (_, k) => Math.min(last, +(start + k * step).toFixed(6)));
  return { start, end, times, w, h, delayMs, realFps: +(1000 / delayMs).toFixed(2), notes };
}

/** "clip.mp4" -> "clip.gif" */
export const gifName = (name: string) => `${name.replace(/\.[^./\\]+$/, '') || 'video'}.gif`;
