// Browser helpers shared by the video tools: open a local video file, seek precisely, probe the frame rate.
// Files are played from object URLs through lib/media.ts; nothing leaves the tab.
import { blobMedia, release } from '../../lib/media';
import { estimateFps, inspectContainer, type Container } from './logic';

export { VIDEO_ACCEPT } from './common';
/** Re-encoding and frame grabbing load the whole file into memory. */
export const MAX_BYTES = 2_000_000_000;

function wait(el: HTMLMediaElement, ev: string, ms: number, ok: () => boolean = () => true): Promise<boolean> {
  return new Promise((res) => {
    const done = (v: boolean) => { clearTimeout(t); el.removeEventListener(ev, on); res(v); };
    const on = () => { if (ok()) done(true); };
    const t = setTimeout(() => done(false), ms);
    el.addEventListener(ev, on);
  });
}

/** Seek and wait until the frame at `t` is ready to draw. */
export async function seek(v: HTMLVideoElement, t: number): Promise<void> {
  if (Math.abs(v.currentTime - t) < 1e-6 && v.readyState >= 2 && !v.seeking) return;
  const p = wait(v, 'seeked', 15_000);
  v.currentTime = t;
  if (!(await p)) throw new Error('Seeking timed out. The file may be damaged or very large.');
}

/**
 * A detached, muted <video> for a file, with a finite duration. Files written by MediaRecorder often have
 * no duration in their header; seeking far past the end makes the browser find it.
 */
export async function openVideo(file: Blob): Promise<HTMLVideoElement> {
  if (file.size > MAX_BYTES) throw new Error('This file is larger than 2 GB, which is more than a browser tab can safely hold.');
  let v: HTMLVideoElement;
  try { v = await blobMedia(file, 'video'); } catch { throw new Error('Your browser can’t decode this video. Try a WebM or MP4 file (H.264, VP8, VP9 or AV1).'); }
  if (!v.videoWidth) { release(v); throw new Error('No picture found: this file has no video track your browser can decode.'); }
  if (!Number.isFinite(v.duration)) {
    const found = wait(v, 'durationchange', 10_000, () => Number.isFinite(v.duration));
    v.currentTime = 1e7;
    await found;
    await seek(v, 0).catch(() => {});
  }
  if (!(v.duration > 0) || !Number.isFinite(v.duration)) { release(v); throw new Error('The length of this video could not be read.'); }
  return v;
}

/** Container facts read from the file's own bytes (null if the format isn't recognised). */
export function readContainer(file: Blob): Promise<Container | null> {
  return inspectContainer(file.size, async (o, n) => new Uint8Array(await file.slice(o, o + n).arrayBuffer())).catch(() => null);
}

type FrameCb = (now: number, m: { mediaTime: number }) => void;
type RVFC = HTMLVideoElement & { requestVideoFrameCallback?: (cb: FrameCb) => number; cancelVideoFrameCallback?: (h: number) => void };

/** Play up to `ms` of the video muted and measure the gaps between presented frames. */
export async function probeFps(v: HTMLVideoElement, ms = 1000): Promise<number | null> {
  const r = v as RVFC;
  if (!r.requestVideoFrameCallback) return null;
  const times: number[] = [];
  let h = 0;
  const done = new Promise<void>((res) => {
    const t0 = performance.now();
    const cb: FrameCb = (_now, m) => { times.push(m.mediaTime); if (performance.now() - t0 < ms && !v.ended) h = r.requestVideoFrameCallback!(cb); else res(); };
    h = r.requestVideoFrameCallback!(cb);
    v.addEventListener('ended', () => res(), { once: true });
    setTimeout(res, ms + 500);
  });
  v.muted = true;
  try { await v.play(); await done; } catch { /* autoplay refused: no estimate */ }
  r.cancelVideoFrameCallback?.(h);
  v.pause();
  await seek(v, 0).catch(() => {});
  return estimateFps(times);
}

export { release };

/** Seek to each time in turn and call `fn` while that frame is showing. Rejects with AbortError when cancelled. */
export async function eachFrame(v: HTMLVideoElement, times: number[], fn: (i: number, t: number) => Promise<void> | void, onProgress: (fraction: number) => void, signal: AbortSignal): Promise<void> {
  for (let i = 0; i < times.length; i++) {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    await seek(v, times[i]);
    await fn(i, times[i]);
    onProgress((i + 1) / times.length);
  }
}
