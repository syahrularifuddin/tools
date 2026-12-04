// Audio core shared by the B18 audio tools: an in-memory PCM model, a WAV reader/writer,
// level statistics and the editing operations (trim, gain, fades, normalize, silence removal,
// channel mapping, resampling). Pure functions only: no DOM, no Web Audio.

/** Decoded audio: one Float32Array per channel, all the same length, samples in −1…1. */
export interface Audio { rate: number; channels: Float32Array[] }

/** Longest input the tools accept (keeps memory in the hundreds of MB at worst). */
export const MAX_SECONDS = 30 * 60;

export const frames = (a: Audio) => a.channels[0]?.length ?? 0;
export const duration = (a: Audio) => (a.rate > 0 ? frames(a) / a.rate : 0);

const mapCh = (a: Audio, f: (c: Float32Array) => Float32Array): Audio => ({ rate: a.rate, channels: a.channels.map(f) });

// ---------------------------------------------------------------- formatting

/** 62.345 → "1:02.35"; 3723.4 → "1:02:03.40". */
export function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const cs = Math.round(sec * 100);
  const h = Math.floor(cs / 360000), m = Math.floor((cs % 360000) / 6000), s = (cs % 6000) / 100;
  const ss = s.toFixed(2).padStart(5, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** "1:02.5", "62.5", "1:00:00" → seconds; NaN for junk. */
export function parseTime(str: string): number {
  const t = str.trim().replace(',', '.');
  if (!/^\d+(:\d{1,2}){0,2}(\.\d*)?$|^\d*\.\d+$/.test(t)) return NaN;
  return t.split(':').reduce((acc, part) => acc * 60 + Number(part), 0);
}

export const toDb = (lin: number) => (lin > 0 ? 20 * Math.log10(lin) : -Infinity);
export const fromDb = (db: number) => 10 ** (db / 20);

/** Level in dBFS as display text ("−6.0 dBFS", "−∞ dBFS" for silence). */
export function fmtDb(lin: number, unit = 'dBFS'): string {
  const db = toDb(lin);
  return `${Number.isFinite(db) ? (Math.round(db * 10) / 10 || 0).toFixed(1).replace('-', '−') : '−∞'} ${unit}`;
}

// ---------------------------------------------------------------- WAV

export type Bits = '16' | '24' | '32f';
export const BITS: { value: Bits; label: string }[] = [
  { value: '16', label: '16-bit' }, { value: '24', label: '24-bit' }, { value: '32f', label: '32-bit float' },
];

/** RIFF/WAVE writer: PCM 16/24-bit or IEEE float 32-bit, interleaved. Samples are clipped to −1…1 for PCM. */
export function encodeWav(a: Audio, bits: Bits = '16'): Uint8Array<ArrayBuffer> {
  const ch = a.channels.length, n = frames(a);
  const bps = bits === '16' ? 2 : bits === '24' ? 3 : 4;
  const block = ch * bps, size = n * block;
  const out = new Uint8Array(44 + size);
  const v = new DataView(out.buffer);
  const str = (p: number, s: string) => { for (let i = 0; i < 4; i++) out[p + i] = s.charCodeAt(i); };
  str(0, 'RIFF'); v.setUint32(4, 36 + size, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, bits === '32f' ? 3 : 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, a.rate, true); v.setUint32(28, a.rate * block, true); v.setUint16(32, block, true); v.setUint16(34, bps * 8, true);
  str(36, 'data'); v.setUint32(40, size, true);
  let p = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < ch; c++) {
      const x = a.channels[c][i];
      if (bits === '32f') { v.setFloat32(p, x, true); p += 4; continue; }
      const s = x > 1 ? 1 : x < -1 ? -1 : x || 0;
      if (bits === '16') { v.setInt16(p, Math.round(s * 32767), true); p += 2; } else {
        const q = Math.round(s * 8388607);
        out[p] = q & 255; out[p + 1] = (q >> 8) & 255; out[p + 2] = (q >> 16) & 255; p += 3;
      }
    }
  }
  return out;
}

export interface WavFormat { tag: number; channels: number; rate: number; bits: number; dataStart: number; dataSize: number }

export const isWav = (b: Uint8Array) => b.length >= 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WAVE';
const ascii = (b: Uint8Array, p: number, n: number) => String.fromCharCode(...b.subarray(p, p + n));

/** Walk the RIFF chunks and return the format and where the samples are. Throws a readable error. */
export function wavFormat(b: Uint8Array): WavFormat {
  if (!isWav(b)) throw new Error('This is not a WAV file.');
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let fmt: Omit<WavFormat, 'dataStart' | 'dataSize'> | null = null;
  let data: { start: number; size: number } | null = null;
  for (let p = 12; p + 8 <= b.length;) {
    const id = ascii(b, p, 4), size = v.getUint32(p + 4, true), body = p + 8;
    if (id === 'fmt ' && body + 16 <= b.length) {
      let tag = v.getUint16(body, true);
      if (tag === 0xfffe && size >= 40 && body + 26 <= b.length) tag = v.getUint16(body + 24, true); // WAVE_FORMAT_EXTENSIBLE
      fmt = { tag, channels: v.getUint16(body + 2, true), rate: v.getUint32(body + 4, true), bits: v.getUint16(body + 14, true) };
    } else if (id === 'data') {
      data = { start: body, size: Math.min(size, b.length - body) }; // streamed files may say 0xFFFFFFFF
      break;
    }
    p = body + size + (size & 1);
  }
  if (!fmt || !data) throw new Error('This WAV file is missing its format or data section.');
  return { ...fmt, dataStart: data.start, dataSize: data.size };
}

/** RIFF/WAVE reader: PCM 8/16/24/32-bit and IEEE float 32/64-bit. Other codecs throw (the browser may still decode them). */
export function decodeWav(b: Uint8Array): Audio {
  const f = wavFormat(b);
  const ok = (f.tag === 1 && [8, 16, 24, 32].includes(f.bits)) || (f.tag === 3 && (f.bits === 32 || f.bits === 64));
  if (!ok) throw new Error(`WAV encoding ${f.tag}/${f.bits}-bit is not supported here.`);
  if (f.channels < 1 || f.channels > 32 || f.rate < 1 || f.rate > 768000) throw new Error('This WAV file has an invalid header.');
  const bps = f.bits / 8, ch = f.channels, n = Math.floor(f.dataSize / (bps * ch));
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const channels = Array.from({ length: ch }, () => new Float32Array(n));
  let p = f.dataStart;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < ch; c++) {
      let x: number;
      if (f.tag === 3) x = f.bits === 32 ? v.getFloat32(p, true) : v.getFloat64(p, true);
      else if (f.bits === 16) x = v.getInt16(p, true) / 32768;
      else if (f.bits === 24) x = (((b[p + 2] << 24) | (b[p + 1] << 16) | (b[p] << 8)) >> 8) / 8388608;
      else if (f.bits === 32) x = v.getInt32(p, true) / 2147483648;
      else x = (b[p] - 128) / 128;
      channels[c][i] = x;
      p += bps;
    }
  }
  return { rate: f.rate, channels };
}

const MP3_RATES = [[11025, 12000, 8000], [0, 0, 0], [22050, 24000, 16000], [44100, 48000, 32000]];

/** The sample rate stored in an MP3, FLAC or Ogg header, so the browser decodes at the file's own rate. Null if unknown. */
export function sniffRate(b: Uint8Array): number | null {
  if (ascii(b, 0, 4) === 'fLaC' && b.length > 20) return (b[18] << 12) | (b[19] << 4) | (b[20] >> 4) || null;
  if (ascii(b, 0, 4) === 'OggS') {
    const head = ascii(b, 0, Math.min(b.length, 256));
    if (head.includes('OpusHead')) return 48000;
    const i = head.indexOf('\x01vorbis');
    if (i >= 0 && i + 16 <= b.length) return (b[i + 12] | (b[i + 13] << 8) | (b[i + 14] << 16) | (b[i + 15] << 24)) >>> 0 || null;
    return null;
  }
  let p = 0;
  if (ascii(b, 0, 3) === 'ID3' && b.length > 10) p = 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) + (b[5] & 16 ? 10 : 0);
  for (const end = Math.min(b.length - 3, p + 65536); p < end; p++) {
    if (b[p] !== 0xff || (b[p + 1] & 0xe0) !== 0xe0) continue;
    const ver = (b[p + 1] >> 3) & 3, layer = (b[p + 1] >> 1) & 3, ri = (b[p + 2] >> 2) & 3;
    if (ver !== 1 && layer !== 0 && ri !== 3 && (b[p + 2] >> 4) !== 15) return MP3_RATES[ver][ri];
  }
  return null;
}

// ---------------------------------------------------------------- statistics

export function peak(a: Audio): number {
  let m = 0;
  for (const c of a.channels) for (let i = 0; i < c.length; i++) { const x = Math.abs(c[i]); if (x > m) m = x; }
  return m;
}

/** RMS over all channels and samples. */
export function rms(a: Audio): number {
  let s = 0, n = 0;
  for (const c of a.channels) { for (let i = 0; i < c.length; i++) s += c[i] * c[i]; n += c.length; }
  return n ? Math.sqrt(s / n) : 0;
}

/** Min/max per display column (all channels together), interleaved [min0, max0, min1, max1, …]. */
export function peaks(a: Audio, cols: number): Float32Array {
  const n = frames(a), out = new Float32Array(cols * 2);
  if (!n) return out;
  for (let c = 0; c < cols; c++) {
    const from = Math.floor((c * n) / cols), to = Math.max(from + 1, Math.floor(((c + 1) * n) / cols));
    let lo = Infinity, hi = -Infinity;
    for (const ch of a.channels) for (let i = from; i < to && i < n; i++) { const x = ch[i]; if (x < lo) lo = x; if (x > hi) hi = x; }
    out[c * 2] = Number.isFinite(lo) ? lo : 0; out[c * 2 + 1] = Number.isFinite(hi) ? hi : 0;
  }
  return out;
}

// ---------------------------------------------------------------- operations (each returns new audio)

export function slice(a: Audio, from: number, to: number): Audio {
  return mapCh(a, (c) => c.slice(Math.max(0, from), Math.max(0, to)));
}

/** Remove frames [from, to). */
export function cut(a: Audio, from: number, to: number): Audio {
  return mapCh(a, (c) => { const o = new Float32Array(c.length - (to - from)); o.set(c.subarray(0, from)); o.set(c.subarray(to), from); return o; });
}

export function concat(parts: Audio[]): Audio {
  const n = parts.reduce((s, p) => s + frames(p), 0), ch = parts[0].channels.length;
  const channels = Array.from({ length: ch }, () => new Float32Array(n));
  let at = 0;
  for (const p of parts) { for (let c = 0; c < ch; c++) channels[c].set(p.channels[c] ?? p.channels[0], at); at += frames(p); }
  return { rate: parts[0].rate, channels };
}

export type ChannelMode = 'keep' | 'mix' | 'left' | 'right' | 'swap';

export function mapChannels(a: Audio, mode: ChannelMode): Audio {
  const [l, r = l] = a.channels;
  if (mode === 'left') return { rate: a.rate, channels: [l.slice()] };
  if (mode === 'right') return { rate: a.rate, channels: [r.slice()] };
  if (mode === 'swap') return a.channels.length < 2 ? a : { rate: a.rate, channels: [r.slice(), l.slice(), ...a.channels.slice(2)] };
  if (mode === 'mix' && a.channels.length > 1) {
    const o = new Float32Array(l.length), k = 1 / a.channels.length;
    for (const c of a.channels) for (let i = 0; i < o.length; i++) o[i] += c[i] * k;
    return { rate: a.rate, channels: [o] };
  }
  return a;
}

export function gain(a: Audio, g: number): Audio {
  return g === 1 ? a : mapCh(a, (c) => c.map((x) => x * g));
}

export function reverse(a: Audio): Audio {
  return mapCh(a, (c) => c.slice().reverse());
}

export type Curve = 'linear' | 'power' | 'exp';
/** Fade-in gain for x in 0…1 (a fade-out uses the same curve mirrored). */
export function curveGain(x: number, curve: Curve): number {
  x = Math.min(1, Math.max(0, x));
  return curve === 'power' ? Math.sin((x * Math.PI) / 2) : curve === 'exp' ? x * x * x : x;
}

export function fade(a: Audio, inSec: number, outSec: number, curve: Curve): Audio {
  const n = frames(a);
  const fi = Math.min(n, Math.round(inSec * a.rate)), fo = Math.min(n, Math.round(outSec * a.rate));
  if (!fi && !fo) return a;
  return mapCh(a, (src) => {
    const c = src.slice();
    for (let i = 0; i < fi; i++) c[i] *= curveGain(i / fi, curve);
    for (let i = 0; i < fo; i++) c[n - 1 - i] *= curveGain(i / fo, curve);
    return c;
  });
}

/** Gain that brings the peak (or RMS) to `targetDb`. RMS gain is held back so the peak stays at 0 dBFS. */
export function normalizeGain(a: Audio, mode: 'peak' | 'rms', targetDb: number): { gain: number; limited: boolean } {
  const pk = peak(a);
  if (!pk) return { gain: 1, limited: false };
  const level = mode === 'peak' ? pk : rms(a);
  const g = fromDb(targetDb) / level;
  return mode === 'rms' && g * pk > 1 ? { gain: 1 / pk, limited: true } : { gain: g, limited: false };
}

/** Silent stretches (every channel below `thresholdDb` for at least `minSec`), as [from, to) frame ranges. Resolution is 10 ms. */
export function silentRegions(a: Audio, thresholdDb: number, minSec: number): [number, number][] {
  const n = frames(a), block = Math.max(1, Math.round(a.rate / 100)), lim = fromDb(thresholdDb);
  const minLen = Math.max(1, Math.round(minSec * a.rate)), out: [number, number][] = [];
  let start = -1;
  for (let b = 0; b < n; b += block) {
    let loud = false;
    for (const c of a.channels) { for (let i = b; i < b + block && i < n; i++) if (Math.abs(c[i]) >= lim) { loud = true; break; } if (loud) break; }
    if (!loud && start < 0) start = b;
    if (loud && start >= 0) { if (b - start >= minLen) out.push([start, b]); start = -1; }
  }
  if (start >= 0 && n - start >= minLen) out.push([start, n]);
  return out;
}

/** Remove long silences: leading and trailing ones entirely, the ones in between down to `keepSec`. */
export function removeSilence(a: Audio, thresholdDb: number, minSec: number, keepSec: number): { audio: Audio; removed: number; count: number } {
  const n = frames(a), keep = Math.round(Math.max(0, keepSec) * a.rate), parts: Audio[] = [];
  let at = 0, removed = 0, count = 0;
  for (const [s, e] of silentRegions(a, thresholdDb, minSec)) {
    if (s === 0 && e === n) continue; // all silent: leave it alone
    const edge = s === 0 || e === n;
    const from = edge ? s : s + Math.floor(keep / 2), to = edge ? e : e - Math.ceil(keep / 2);
    if (to <= from) continue;
    parts.push(slice(a, at, from));
    removed += to - from;
    at = to;
    count++;
  }
  parts.push(slice(a, at, n));
  return { audio: count ? concat(parts) : a, removed: removed / a.rate, count };
}

const sinc = (x: number) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));

/** Windowed-sinc (Lanczos, a = 3) resampler: output sample i reads the input at i × step. A low-pass follows when step > 1. */
export function resampleChannel(x: Float32Array, step: number, outLen = Math.round(x.length / step)): Float32Array {
  const y = new Float32Array(Math.max(0, outLen)), n = x.length;
  if (step === 1) { y.set(x.subarray(0, y.length)); return y; }
  const A = 3, scale = Math.min(1, 1 / step), half = Math.ceil(A / scale);
  for (let i = 0; i < y.length; i++) {
    const pos = i * step, c = Math.floor(pos);
    let sum = 0, wsum = 0;
    for (let k = c - half + 1; k <= c + half; k++) {
      const d = (pos - k) * scale;
      if (d <= -A || d >= A) continue;
      const w = sinc(d) * sinc(d / A);
      wsum += w;
      if (k >= 0 && k < n) sum += x[k] * w;
    }
    y[i] = wsum ? sum / wsum : 0;
  }
  return y;
}

/** Play faster/slower like a tape: duration ÷ speed, pitch × speed. */
export function changeSpeed(a: Audio, speed: number): Audio {
  return speed === 1 ? a : mapCh(a, (c) => resampleChannel(c, speed));
}

/** Convert to another sample rate (same duration and pitch). */
export function convertRate(a: Audio, rate: number): Audio {
  if (rate === a.rate) return a;
  const step = a.rate / rate, len = Math.round(frames(a) / step);
  return { rate, channels: a.channels.map((c) => resampleChannel(c, step, len)) };
}

// ---------------------------------------------------------------- the editor pipeline

export interface EditOpts {
  /** Selection in seconds; `trim` keeps it, cuts it out, or ignores it. */
  start: number; end: number; trim: 'off' | 'keep' | 'cut';
  channels: ChannelMode;
  silence: { threshold: number; min: number; keep: number } | null;
  speed: number;
  /** Output sample rate; 0 keeps the file's own. */
  rate: number;
  gainDb: number;
  normalize: { mode: 'peak' | 'rms'; target: number } | null;
  reverse: boolean;
  fadeIn: number; fadeOut: number; curve: Curve;
}

export const NEUTRAL: EditOpts = {
  start: 0, end: Infinity, trim: 'off', channels: 'keep', silence: null, speed: 1, rate: 0, gainDb: 0,
  normalize: null, reverse: false, fadeIn: 0, fadeOut: 0, curve: 'linear',
};

export interface Rendered { audio: Audio; notes: string[]; clipped: boolean }

/** Apply the edits in a fixed order: selection, channels, silence, speed, sample rate, gain, normalize, reverse, fades. */
export function render(src: Audio, o: EditOpts): Rendered {
  let a = src;
  const notes: string[] = [];
  const n = frames(a);
  if (o.trim !== 'off') {
    const s = Math.min(n, Math.max(0, Math.round(o.start * a.rate))), e = Math.min(n, Math.max(s, Math.round(Math.min(o.end, n / a.rate) * a.rate)));
    a = o.trim === 'keep' ? slice(a, s, e) : cut(a, s, e);
  }
  a = mapChannels(a, o.channels);
  if (o.silence) {
    const r = removeSilence(a, o.silence.threshold, o.silence.min, o.silence.keep);
    a = r.audio;
    notes.push(r.count ? `Shortened ${r.count} silent ${r.count === 1 ? 'stretch' : 'stretches'}, ${fmtTime(r.removed)} removed.` : 'No silence long enough was found.');
  }
  a = changeSpeed(a, o.speed);
  if (o.rate > 0) a = convertRate(a, o.rate);
  a = gain(a, fromDb(o.gainDb));
  if (o.normalize) {
    const g = normalizeGain(a, o.normalize.mode, o.normalize.target);
    a = gain(a, g.gain);
    notes.push(g.gain === 1 && !peak(a) ? 'The audio is silent; nothing to normalize.'
      : `Normalized by ${toDb(g.gain) >= 0 ? '+' : '−'}${Math.abs(toDb(g.gain)).toFixed(1)} dB${g.limited ? ', held back so the peak stays at 0 dBFS' : ''}.`);
  }
  if (o.reverse) a = reverse(a);
  a = fade(a, o.fadeIn, o.fadeOut, o.curve);
  return { audio: a, notes, clipped: peak(a) > 1 };
}
