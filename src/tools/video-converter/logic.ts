// Pure planning for the re-encode engine (trim, crop, rotate/mirror, resize, speed, mute, bitrate, format).
// The browser side (encode.ts) plays the video into a canvas and records it with MediaRecorder.
import { parseTime } from '../video-inspector/common';

export type Focus = '' | 'trim' | 'crop' | 'resize' | 'compress' | 'rotate' | 'speed' | 'mute';
export type Quality = 'high' | 'medium' | 'low' | 'custom';
export type Format = 'webm-vp9' | 'webm-vp8' | 'mp4';
export interface Rect { x: number; y: number; w: number; h: number }

/** Re-encoding runs in real time, so long outputs are capped. */
export const MAX_OUT_SECONDS = 30 * 60;
export const MAX_SIDE = 4096;
export const RATIOS = ['16:9', '9:16', '1:1', '4:5', '4:3', '3:4', '21:9'];

const even = (n: number) => Math.max(2, 2 * Math.round(n / 2));

/** Trim range in seconds. Empty end = the end of the video. */
export function timeRange(startStr: string, endStr: string, duration: number): { start: number; end: number } | { error: string } {
  const start = startStr.trim() ? parseTime(startStr) : 0;
  const end = endStr.trim() ? parseTime(endStr) : duration;
  if (Number.isNaN(start)) return { error: 'Start: enter a time like 5, 1:30 or 0:01:02.5.' };
  if (Number.isNaN(end)) return { error: 'End: enter a time like 12, 2:00 or 0:02:10.' };
  if (start >= duration) return { error: `Start is past the end of the video (${+duration.toFixed(2)} s).` };
  const e = Math.min(end, duration);
  if (e - start < 0.1) return { error: 'End must be at least 0.1 s after the start.' };
  return { start, end: e };
}

/** The largest centred crop with the given aspect ratio ("16:9"), in source pixels, even sizes. */
export function ratioCrop(w: number, h: number, ratio: string): Rect {
  const [a, b] = ratio.split(':').map(Number);
  if (!(a > 0 && b > 0)) return { x: 0, y: 0, w, h };
  let cw = w, ch = (w * b) / a;
  if (ch > h) { ch = h; cw = (h * a) / b; }
  cw = Math.min(w, even(Math.floor(cw))); ch = Math.min(h, even(Math.floor(ch)));
  return { x: Math.floor((w - cw) / 2), y: Math.floor((h - ch) / 2), w: cw, h: ch };
}

/** A custom crop rectangle, checked against the frame. */
export function customCrop(w: number, h: number, r: Rect): Rect | { error: string } {
  if (![r.x, r.y, r.w, r.h].every(Number.isFinite)) return { error: 'Crop: enter whole numbers of pixels.' };
  if (r.x < 0 || r.y < 0) return { error: 'Crop: left and top can’t be negative.' };
  if (r.w < 16 || r.h < 16) return { error: 'Crop: the area must be at least 16 × 16 pixels.' };
  if (r.x + r.w > w || r.y + r.h > h) return { error: `Crop: the area goes past the ${w} × ${h} frame.` };
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) };
}

export type Rotation = 0 | 90 | 180 | 270;
export const rotatedSize = (w: number, h: number, rot: Rotation) => (rot % 180 ? { w: h, h: w } : { w, h });

/**
 * Final size. `short` limits the shorter side (720 = "720p", landscape or portrait); `width` sets the width
 * with the height following the aspect ratio. Never upscales; sizes are even (video encoders need that).
 */
export function outputSize(w: number, h: number, opt: { short?: number; width?: number }): { w: number; h: number; capped: boolean } {
  let k = 1;
  if (opt.width && opt.width > 0) k = Math.min(1, opt.width / w);
  else if (opt.short && opt.short > 0) k = Math.min(1, opt.short / Math.min(w, h));
  let capped = false;
  if (Math.max(w, h) * k > MAX_SIDE) { k = MAX_SIDE / Math.max(w, h); capped = true; }
  return { w: even(w * k), h: even(h * k), capped };
}

/** setTransform() arguments that rotate clockwise and mirror the output, plus the size to draw the source at. */
export function drawMatrix(outW: number, outH: number, rot: Rotation, flipH: boolean, flipV: boolean) {
  const r = (rot * Math.PI) / 180;
  const cos = Math.round(Math.cos(r)), sin = Math.round(Math.sin(r));
  const fx = flipH ? -1 : 1, fy = flipV ? -1 : 1;
  const side = rot % 180 !== 0;
  return {
    m: [fx * cos, fy * sin, -fx * sin, fy * cos, outW / 2, outH / 2] as [number, number, number, number, number, number],
    dw: side ? outH : outW,
    dh: side ? outW : outH,
  };
}

/** Apply a setTransform matrix to a point (used to test drawMatrix). */
export const apply = (m: number[], x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

const BPP: Record<Exclude<Quality, 'custom'>, number> = { high: 0.1, medium: 0.05, low: 0.025 };
const AUDIO: Record<Quality, number> = { high: 160_000, medium: 128_000, low: 64_000, custom: 128_000 };

/** Target bitrates (bits/s): bits per pixel per frame at 30 fps, clamped to 150 kbit/s – 25 Mbit/s. */
export function bitrates(w: number, h: number, q: Quality, customKbps?: number): { video: number; audio: number } {
  const video = q === 'custom' ? Math.round((customKbps ?? 0) * 1000) : Math.round(BPP[q] * w * h * 30);
  return { video: Math.min(25_000_000, Math.max(150_000, video)), audio: AUDIO[q] };
}

export const FORMATS: { value: Format; label: string; ext: string; types: string[] }[] = [
  { value: 'webm-vp9', label: 'WebM (VP9)', ext: 'webm', types: ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp9'] },
  { value: 'webm-vp8', label: 'WebM (VP8)', ext: 'webm', types: ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp8', 'video/webm'] },
  { value: 'mp4', label: 'MP4 (H.264)', ext: 'mp4', types: ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4'] },
];

/** First MIME type of a format the recorder supports, or null. */
export function pickMime(format: Format, supported: (t: string) => boolean): string | null {
  return FORMATS.find((f) => f.value === format)?.types.find(supported) ?? null;
}

export const SUFFIX: Record<Focus, string> = {
  '': 'converted', trim: 'trimmed', crop: 'cropped', resize: 'resized', compress: 'compressed', rotate: 'rotated', speed: 'speed', mute: 'muted',
};

export function outName(name: string, focus: Focus, ext: string, speed = 1): string {
  const base = name.replace(/\.[^./\\]+$/, '') || 'video';
  const tag = focus === 'speed' ? `${+speed.toFixed(2)}x` : SUFFIX[focus];
  return `${base}-${tag}.${ext}`;
}

export interface PlanInput {
  srcW: number; srcH: number; duration: number;
  start: string; end: string;
  crop: string; // 'none' | ratio | 'custom'
  cropRect: Rect;
  rotate: Rotation; flipH: boolean; flipV: boolean;
  size: string; // 'original' | shorter side in px | 'custom'
  width: number;
  speed: number; mute: boolean;
  quality: Quality; kbps: number;
}

export interface Plan {
  start: number; end: number; crop: Rect; outW: number; outH: number; speed: number; mute: boolean;
  outSeconds: number; video: number; audio: number; estBytes: number; notes: string[];
}

export function plan(i: PlanInput): Plan | { error: string } {
  if (!(i.srcW > 0 && i.srcH > 0 && i.duration > 0)) return { error: 'Open a video first.' };
  const range = timeRange(i.start, i.end, i.duration);
  if ('error' in range) return range;
  const crop = i.crop === 'custom' ? customCrop(i.srcW, i.srcH, i.cropRect) : i.crop === 'none' ? { x: 0, y: 0, w: i.srcW, h: i.srcH } : ratioCrop(i.srcW, i.srcH, i.crop);
  if ('error' in crop) return crop;
  if (!(i.speed >= 0.25 && i.speed <= 4)) return { error: 'Speed must be between 0.25× and 4×.' };
  if (i.size === 'custom' && !(i.width >= 16 && i.width <= MAX_SIDE)) return { error: `Width must be between 16 and ${MAX_SIDE} pixels.` };
  if (i.quality === 'custom' && !(i.kbps >= 100 && i.kbps <= 25_000)) return { error: 'Video bitrate must be between 100 and 25,000 kbit/s.' };
  const rot = rotatedSize(crop.w, crop.h, i.rotate);
  const size = outputSize(rot.w, rot.h, i.size === 'custom' ? { width: i.width } : i.size === 'original' ? {} : { short: Number(i.size) });
  const outSeconds = (range.end - range.start) / i.speed;
  if (outSeconds > MAX_OUT_SECONDS) return { error: `The result would run ${Math.round(outSeconds / 60)} minutes. Re-encoding runs in real time, so the limit is 30 minutes; trim the video first.` };
  const br = bitrates(size.w, size.h, i.quality, i.kbps);
  const notes: string[] = [];
  if (size.capped) notes.push(`scaled down to fit ${MAX_SIDE} px`);
  if (i.size !== 'original' && size.w >= even(rot.w) && size.h >= even(rot.h)) notes.push('kept at the original size (no upscaling)');
  return {
    start: range.start, end: range.end, crop, outW: size.w, outH: size.h, speed: i.speed, mute: i.mute,
    outSeconds, video: br.video, audio: i.mute ? 0 : br.audio,
    estBytes: Math.round(((br.video + (i.mute ? 0 : br.audio)) * outSeconds) / 8), notes,
  };
}
