// Pure helpers for the webcam photo booth: file names, countdown and capture size.

const pad = (n: number) => String(n).padStart(2, '0');

/** "photo-2026-12-04-093015.png" (local time, to the second); `n` > 1 adds "-2", "-3"… for bursts in the same second. */
export function photoName(d: Date, ext: 'png' | 'jpg', n = 1): string {
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `photo-${stamp}${n > 1 ? `-${n}` : ''}.${ext}`;
}

/** Whole seconds left on a countdown started at `startMs` (3, 2, 1, then 0 = shoot). */
export function countdownLeft(startMs: number, nowMs: number, secs: number): number {
  if (!(secs > 0)) return 0;
  return Math.max(0, Math.ceil(secs - (nowMs - startMs) / 1000));
}

/** Output size for a camera frame: the frame itself, scaled down if its long side exceeds `max`. Null until the camera reports a size. */
export function captureSize(w: number, h: number, max = 4096): { w: number; h: number } | null {
  if (!(w > 0 && h > 0)) return null;
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.round(w * k), h: Math.round(h * k) };
}
