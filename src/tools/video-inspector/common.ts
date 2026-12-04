// Small, DOM-free helpers the video tools need up front (the rest loads with the file).

export const VIDEO_ACCEPT = 'video/*,.webm,.mkv,.mp4,.m4v,.mov,.ogv';
export const VIDEO_HINT = 'WebM, MP4, MOV or MKV that your browser can play.';

/** "1:02.50" (m:ss.cc), "1:02:03.50" past an hour. `digits` = decimals of the seconds. */
export function fmtTime(sec: number, digits = 2): string {
  if (!Number.isFinite(sec) || sec < 0) return '—';
  const f = 10 ** digits;
  const total = Math.round(sec * f) / f;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = (total % 60).toFixed(digits).padStart(digits ? digits + 3 : 2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** Seconds from "90", "1.5", "1:30", "01:02:03.5" (a comma works as the decimal mark). NaN for junk. */
export function parseTime(str: string): number {
  const t = str.trim().replace(',', '.').replace(/\s*s$/i, '');
  if (!/^\d+(\.\d+)?$|^\d+(:[0-5]?\d){1,2}(\.\d+)?$/.test(t)) return NaN;
  return t.split(':').reduce((a, p) => a * 60 + Number(p), 0);
}
