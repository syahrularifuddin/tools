// The in-memory PCM model shared by the audio tools, and what their first paint needs. DSP is in logic.ts.

/** Decoded audio: one Float32Array per channel, all the same length, samples in −1…1. */
export interface Audio { rate: number; channels: Float32Array[] }

/** Longest input the tools accept (keeps memory in the hundreds of MB at worst). */
export const MAX_SECONDS = 30 * 60;

export const frames = (a: Audio) => a.channels[0]?.length ?? 0;
export const duration = (a: Audio) => (a.rate > 0 ? frames(a) / a.rate : 0);

/** 62.345 → "1:02.35"; 3723.4 → "1:02:03.40". */
export function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const cs = Math.round(sec * 100);
  const h = Math.floor(cs / 360000), m = Math.floor((cs % 360000) / 6000), s = (cs % 6000) / 100;
  const ss = s.toFixed(2).padStart(5, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

export type Bits = '16' | '24' | '32f';
/** Size of the WAV encodeWav writes: 44-byte header + frames × channels × bytes per sample. */
export const wavBytes = (a: Audio, bits: Bits) => 44 + frames(a) * a.channels.length * (bits === '16' ? 2 : bits === '24' ? 3 : 4);
export const BITS: { value: Bits; label: string }[] = [
  { value: '16', label: '16-bit' }, { value: '24', label: '24-bit' }, { value: '32f', label: '32-bit float' },
];


/** File picker settings shared by the audio tools. */
export const ACCEPT = 'audio/*,.wav,.mp3,.ogg,.oga,.opus,.flac,.m4a,.aac,.webm';
export const HINT = 'WAV, MP3, OGG, FLAC, M4A or anything your browser plays. Up to 30 minutes.';
