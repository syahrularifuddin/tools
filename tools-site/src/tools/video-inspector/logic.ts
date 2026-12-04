// Pure helpers for the video tools: time formatting/parsing, aspect ratios, frame-rate estimates and a
// small container reader (WebM/Matroska tracks, MP4/MOV sample descriptions). Shared by every B19 tool.

export { fmtTime, parseTime } from './common';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** "16:9", "4:3", or "1.85:1" when the reduced ratio isn't a small one. */
export function aspectLabel(w: number, h: number): string {
  if (!(w > 0 && h > 0)) return '—';
  const g = gcd(Math.round(w), Math.round(h));
  const a = Math.round(w) / g, b = Math.round(h) / g;
  if (a <= 32 && b <= 32) return `${a}:${b}`;
  const r = w / h;
  return r >= 1 ? `${+r.toFixed(2)}:1` : `1:${+(1 / r).toFixed(2)}`;
}

const COMMON_FPS = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60, 90, 120, 15, 12, 10];

/** Snap to a common rate when within 0.5 %, else round to 2 decimals. */
export function snapFps(fps: number): number {
  if (!(fps > 0) || !Number.isFinite(fps)) return NaN;
  const near = COMMON_FPS.reduce((a, c) => (Math.abs(fps - c) < Math.abs(fps - a) ? c : a));
  return Math.abs(fps - near) / near < 0.005 ? near : Math.round(fps * 100) / 100;
}

/** Frame rate from presented frame timestamps (seconds): the median gap between distinct frames. */
export function estimateFps(times: number[]): number | null {
  const t = [...new Set(times.filter(Number.isFinite))].sort((a, b) => a - b);
  const gaps: number[] = [];
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > 1e-4) gaps.push(t[i] - t[i - 1]);
  if (gaps.length < 2) return null;
  gaps.sort((a, b) => a - b);
  const mid = gaps.length >> 1;
  const med = gaps.length % 2 ? gaps[mid] : (gaps[mid - 1] + gaps[mid]) / 2;
  return snapFps(1 / med);
}

/** Overall bitrate in bits per second. */
export const bitrate = (bytes: number, sec: number) => (bytes > 0 && sec > 0 && Number.isFinite(sec) ? (bytes * 8) / sec : NaN);

export function fmtBitrate(bps: number): string {
  if (!Number.isFinite(bps) || bps <= 0) return '—';
  return bps >= 1e6 ? `${(bps / 1e6).toFixed(bps >= 1e7 ? 1 : 2)} Mbit/s` : `${Math.round(bps / 1e3)} kbit/s`;
}

// ---------- containers ----------

export interface Track { kind: 'video' | 'audio' | 'other'; codec: string; id: string; width?: number; height?: number; rate?: number; channels?: number; fps?: number }
export interface Container { format: string; tracks: Track[] }

const CODECS: Record<string, string> = {
  V_VP8: 'VP8', V_VP9: 'VP9', V_AV1: 'AV1', 'V_MPEG4/ISO/AVC': 'H.264', 'V_MPEGH/ISO/HEVC': 'H.265 (HEVC)', V_THEORA: 'Theora',
  'V_MPEG4/ISO/ASP': 'MPEG-4 Part 2', V_MPEG2: 'MPEG-2',
  A_OPUS: 'Opus', A_VORBIS: 'Vorbis', A_AAC: 'AAC', A_FLAC: 'FLAC', A_MPEG_L3: 'MP3', A_AC3: 'AC-3', A_EAC3: 'E-AC-3', A_PCM_INT_LIT: 'PCM',
  avc1: 'H.264', avc3: 'H.264', hvc1: 'H.265 (HEVC)', hev1: 'H.265 (HEVC)', av01: 'AV1', vp08: 'VP8', vp09: 'VP9', mp4v: 'MPEG-4 Part 2',
  apcn: 'ProRes 422', apch: 'ProRes 422 HQ', apcs: 'ProRes 422 LT', apco: 'ProRes 422 Proxy', ap4h: 'ProRes 4444', jpeg: 'Motion JPEG',
  mp4a: 'AAC', Opus: 'Opus', fLaC: 'FLAC', 'ac-3': 'AC-3', 'ec-3': 'E-AC-3', '.mp3': 'MP3', alac: 'ALAC', lpcm: 'PCM', sowt: 'PCM', twos: 'PCM', ipcm: 'PCM',
};
export const codecName = (id: string) => CODECS[id] ?? (id.replace(/^[VA]_/, '') || 'unknown');

const ascii = (b: Uint8Array, p: number, n: number) => String.fromCharCode(...b.subarray(p, p + n));
const u32 = (b: Uint8Array, p: number) => ((b[p] << 24) >>> 0) + (b[p + 1] << 16) + (b[p + 2] << 8) + b[p + 3];
const u16 = (b: Uint8Array, p: number) => (b[p] << 8) + b[p + 1];

/** Which container the first bytes belong to. */
export function sniffFormat(b: Uint8Array): string | null {
  if (b.length >= 4 && u32(b, 0) === 0x1a45dfa3) return /webm/.test(ascii(b, 0, Math.min(64, b.length))) ? 'WebM' : 'Matroska';
  if (b.length >= 12 && ascii(b, 4, 4) === 'ftyp') return ascii(b, 8, 4) === 'qt  ' ? 'QuickTime (MOV)' : 'MP4';
  if (b.length >= 8 && ['moov', 'mdat', 'wide', 'free'].includes(ascii(b, 4, 4))) return 'QuickTime (MOV)';
  if (ascii(b, 0, 4) === 'OggS') return 'Ogg';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'AVI ') return 'AVI';
  return null;
}

// EBML variable-length integers. IDs keep their marker bits; sizes drop them (all ones = unknown size).
function vint(b: Uint8Array, p: number, id: boolean): { v: number; len: number; unknown: boolean } | null {
  const first = b[p];
  if (first === undefined || first === 0) return null;
  let len = 1, mask = 0x80;
  while (!(first & mask)) { len++; mask >>= 1; }
  if (p + len > b.length) return null;
  let v = id ? first : first & (mask - 1);
  let ones = (first & (mask - 1)) === mask - 1;
  for (let i = 1; i < len; i++) { v = v * 256 + b[p + i]; if (b[p + i] !== 0xff) ones = false; }
  return { v, len, unknown: !id && ones };
}

type El = { id: number; start: number; end: number; unknown: boolean };
function* elements(b: Uint8Array, from: number, to: number): Generator<El> {
  let p = from;
  while (p < to) {
    const id = vint(b, p, true);
    if (!id) return;
    const size = vint(b, p + id.len, false);
    if (!size) return;
    const start = p + id.len + size.len;
    const end = size.unknown ? to : Math.min(to, start + size.v);
    yield { id: id.v, start, end, unknown: size.unknown };
    if (size.unknown) return;
    p = end;
  }
}
const uint = (b: Uint8Array, e: El) => { let v = 0; for (let i = e.start; i < e.end; i++) v = v * 256 + b[i]; return v; };
const float = (b: Uint8Array, e: El) => {
  const dv = new DataView(b.buffer, b.byteOffset + e.start, e.end - e.start);
  return e.end - e.start === 4 ? dv.getFloat32(0) : e.end - e.start === 8 ? dv.getFloat64(0) : NaN;
};

/** Tracks of a WebM/Matroska file from its first bytes (the Tracks element sits before the clusters). */
export function parseMatroska(b: Uint8Array): Track[] {
  const tracks: Track[] = [];
  for (const top of elements(b, 0, b.length)) {
    if (top.id !== 0x18538067) continue; // Segment
    for (const el of elements(b, top.start, top.end)) {
      if (el.id === 0x1f43b675) return tracks; // Cluster: tracks come before media data
      if (el.id !== 0x1654ae6b) continue; // Tracks
      for (const te of elements(b, el.start, el.end)) {
        if (te.id !== 0xae) continue;
        const t: Track = { kind: 'other', codec: '', id: '' };
        for (const f of elements(b, te.start, te.end)) {
          if (f.id === 0x83) { const k = uint(b, f); t.kind = k === 1 ? 'video' : k === 2 ? 'audio' : 'other'; }
          else if (f.id === 0x86) t.id = ascii(b, f.start, f.end - f.start).replace(/\0+$/, '');
          else if (f.id === 0x23e383) { const ns = uint(b, f); if (ns > 0) t.fps = snapFps(1e9 / ns); }
          else if (f.id === 0xe0) for (const v of elements(b, f.start, f.end)) {
            if (v.id === 0xb0) t.width = uint(b, v);
            else if (v.id === 0xba) t.height = uint(b, v);
          }
          else if (f.id === 0xe1) for (const a of elements(b, f.start, f.end)) {
            if (a.id === 0xb5) t.rate = float(b, a);
            else if (a.id === 0x9f) t.channels = uint(b, a);
          }
        }
        t.codec = codecName(t.id);
        if (t.kind === 'audio' && t.rate === undefined) t.rate = 8000; // Matroska default
        if (t.kind === 'audio' && t.channels === undefined) t.channels = 1;
        tracks.push(t);
      }
      return tracks;
    }
  }
  return tracks;
}

type Box = { type: string; start: number; end: number };
function* boxes(b: Uint8Array, from: number, to: number): Generator<Box> {
  let p = from;
  while (p + 8 <= to) {
    let size = u32(b, p), head = 8;
    if (size === 1) { if (p + 16 > to) return; size = u32(b, p + 8) * 2 ** 32 + u32(b, p + 12); head = 16; }
    else if (size === 0) size = to - p;
    if (size < head) return;
    yield { type: ascii(b, p + 4, 4), start: p + head, end: Math.min(to, p + size) };
    p += size;
  }
}
const child = (b: Uint8Array, box: Box, type: string) => { for (const c of boxes(b, box.start, box.end)) if (c.type === type) return c; return null; };

/** Tracks from MP4/MOV bytes that contain the `moov` box (the whole file, or just that box). */
export function parseMp4(b: Uint8Array): Track[] {
  const tracks: Track[] = [];
  const top = [...boxes(b, 0, b.length)];
  const moov = top.find((x) => x.type === 'moov');
  if (!moov) return tracks;
  for (const trak of boxes(b, moov.start, moov.end)) {
    if (trak.type !== 'trak') continue;
    const mdia = child(b, trak, 'mdia');
    if (!mdia) continue;
    const hdlr = child(b, mdia, 'hdlr');
    const mdhd = child(b, mdia, 'mdhd');
    const stbl = (() => { const minf = child(b, mdia, 'minf'); return minf && child(b, minf, 'stbl'); })();
    const handler = hdlr ? ascii(b, hdlr.start + 8, 4) : '';
    const t: Track = { kind: handler === 'vide' ? 'video' : handler === 'soun' ? 'audio' : 'other', codec: '', id: '' };
    const stsd = stbl && child(b, stbl, 'stsd');
    if (stsd && stsd.start + 16 <= stsd.end) {
      const e = stsd.start + 8;
      t.id = ascii(b, e + 4, 4);
      if (t.kind === 'video' && e + 36 <= stsd.end) { t.width = u16(b, e + 32); t.height = u16(b, e + 34); }
      if (t.kind === 'audio' && e + 36 <= stsd.end) { t.channels = u16(b, e + 24); t.rate = u16(b, e + 32); }
    }
    const stts = stbl && child(b, stbl, 'stts');
    if (t.kind === 'video' && mdhd && stts) {
      const scale = b[mdhd.start] === 1 ? u32(b, mdhd.start + 20) : u32(b, mdhd.start + 12);
      const n = u32(b, stts.start + 4);
      let count = 0, dur = 0;
      for (let i = 0; i < n && stts.start + 16 + i * 8 <= stts.end; i++) { const c = u32(b, stts.start + 8 + i * 8); count += c; dur += c * u32(b, stts.start + 12 + i * 8); }
      if (scale && dur && count > 1) t.fps = snapFps((count * scale) / dur);
    }
    t.codec = codecName(t.id);
    tracks.push(t);
  }
  return tracks;
}

/**
 * Read a container's format and tracks through `read(offset, length)` (e.g. Blob slices), touching only
 * the header of Matroska files and the box headers plus `moov` of MP4/MOV files.
 */
export async function inspectContainer(size: number, read: (offset: number, length: number) => Promise<Uint8Array>): Promise<Container | null> {
  const head = await read(0, Math.min(size, 1 << 19));
  const format = sniffFormat(head);
  if (!format) return null;
  if (format === 'WebM' || format === 'Matroska') return { format, tracks: parseMatroska(head) };
  if (!format.startsWith('MP4') && !format.startsWith('Quick')) return { format, tracks: [] };
  let p = 0;
  for (let i = 0; i < 4096 && p + 8 <= size; i++) {
    const h = await read(p, 16);
    let len = u32(h, 0);
    if (len === 1) len = u32(h, 8) * 2 ** 32 + u32(h, 12);
    else if (len === 0) len = size - p;
    if (len < 8) break;
    if (ascii(h, 4, 4) === 'moov') {
      if (len > 64 * 1024 * 1024) break; // a sane moov is far smaller
      return { format, tracks: parseMp4(await read(p, len)) };
    }
    p += len;
  }
  return { format, tracks: [] };
}
