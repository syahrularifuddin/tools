// Pure helpers for the recorders (screen, webcam, voice): clock text, file names, MIME choice, level meter.

export type Source = 'screen' | 'camera' | 'mic';

/** Elapsed milliseconds as "0:07", "12:05" or "1:02:03". Negative/NaN reads as 0. */
export function fmtClock(ms: number): string {
  const t = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0;
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "screen-recording-2026-12-04-1530.webm" (local time). */
export function recordingName(source: Source, d: Date, ext: string): string {
  const base = source === 'screen' ? 'screen-recording' : source === 'camera' ? 'webcam-recording' : 'voice-recording';
  return `${base}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.${ext}`;
}

const VIDEO_TYPES = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
const AUDIO_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];

/** First MIME type the browser can record, or '' to let MediaRecorder choose. */
export function pickMime(source: Source, isSupported: (t: string) => boolean): string {
  return (source === 'mic' ? AUDIO_TYPES : VIDEO_TYPES).find((t) => { try { return isSupported(t); } catch { return false; } }) ?? '';
}

/** File extension for a recorded MIME type ("video/webm;codecs=vp9" → "webm"). */
export function extFor(mime: string, source: Source): string {
  if (/mp4/.test(mime)) return source === 'mic' ? 'm4a' : 'mp4';
  if (/ogg/.test(mime)) return 'ogg';
  return 'webm';
}

/**
 * Meter position 0…1 from time-domain samples (AnalyserNode.getFloatTimeDomainData, −1…1).
 * RMS in dBFS mapped linearly from −60 dB (0) to 0 dB (1).
 */
export function levelFromSamples(x: ArrayLike<number>): number {
  if (!x.length) return 0;
  let sum = 0;
  for (let i = 0; i < x.length; i++) sum += x[i] * x[i];
  const rms = Math.sqrt(sum / x.length);
  if (!(rms > 0)) return 0;
  const db = 20 * Math.log10(rms);
  return Math.min(1, Math.max(0, (db + 60) / 60));
}

/** Recordings are held in memory; stop automatically after this long. */
export const MAX_MS = 60 * 60 * 1000;
