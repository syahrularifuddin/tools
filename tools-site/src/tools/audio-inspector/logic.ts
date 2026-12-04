// Audio file facts: container/codec from the first bytes, level statistics per channel, and an
// approximate integrated loudness after ITU-R BS.1770 (K-weighting, 400 ms gated blocks).
import { isWav, wavFormat, type Audio } from '../audio-editor/logic';

const ascii = (b: Uint8Array, p: number, n: number) => String.fromCharCode(...b.subarray(p, p + n));

const WAV_CODECS: Record<number, string> = { 2: 'ADPCM', 6: 'A-law', 7: 'µ-law', 0x11: 'IMA ADPCM', 0x55: 'MP3' };

/** Container and codec from the file's first bytes; falls back to the browser's MIME type. */
export function sniffFormat(b: Uint8Array, mime = ''): string {
  if (isWav(b)) {
    try {
      const f = wavFormat(b);
      if (f.tag === 1) return `WAV (PCM ${f.bits}-bit)`;
      if (f.tag === 3) return `WAV (${f.bits}-bit float)`;
      return `WAV (${WAV_CODECS[f.tag] ?? `codec 0x${f.tag.toString(16)}`})`;
    } catch { return 'WAV'; }
  }
  const head = ascii(b, 0, 4);
  if (head === 'fLaC') return 'FLAC';
  if (head === 'OggS') {
    const page = ascii(b, 0, Math.min(b.length, 256));
    return page.includes('OpusHead') ? 'Ogg Opus' : page.includes('\x01vorbis') ? 'Ogg Vorbis' : page.includes('FLAC') ? 'Ogg FLAC' : 'Ogg';
  }
  if (head === 'FORM' && /^AIF[FC]$/.test(ascii(b, 8, 4))) return 'AIFF';
  if (ascii(b, 4, 4) === 'ftyp') return 'MP4 / M4A (usually AAC)';
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'WebM / Matroska';
  if (ascii(b, 0, 3) === 'ID3') return 'MP3';
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return (b[1] & 6) === 0 ? 'AAC (ADTS)' : 'MP3';
  return mime ? mime.replace(/^audio\//, '').toUpperCase() : 'Unknown';
}

export interface ChannelStats { peak: number; rms: number; dc: number; clipped: number }

/** Peak, RMS, DC offset (mean) and samples at full scale for one channel. */
export function channelStats(c: Float32Array): ChannelStats {
  let pk = 0, sq = 0, sum = 0, clipped = 0;
  for (let i = 0; i < c.length; i++) {
    const x = c[i], ax = Math.abs(x);
    if (ax > pk) pk = ax;
    if (ax >= 0.9999) clipped++;
    sq += x * x; sum += x;
  }
  const n = c.length || 1;
  return { peak: pk, rms: Math.sqrt(sq / n), dc: sum / n, clipped };
}

type Biquad = [number, number, number, number, number]; // b0 b1 b2 a1 a2

/** The two K-weighting stages (high shelf, then high-pass) for any sample rate. */
export function kWeighting(rate: number): [Biquad, Biquad] {
  let K = Math.tan((Math.PI * 1681.974450955533) / rate);
  const Q1 = 0.7071752369554196, Vh = 10 ** (3.999843853973347 / 20), Vb = Vh ** 0.4996667741545416;
  let a0 = 1 + K / Q1 + K * K;
  const shelf: Biquad = [(Vh + (Vb * K) / Q1 + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q1 + K * K) / a0, (2 * (K * K - 1)) / a0, (1 - K / Q1 + K * K) / a0];
  K = Math.tan((Math.PI * 38.13547087602444) / rate);
  const Q2 = 0.5003270373238773;
  a0 = 1 + K / Q2 + K * K;
  return [shelf, [1, -2, 1, (2 * (K * K - 1)) / a0, (1 - K / Q2 + K * K) / a0]];
}

/**
 * Integrated loudness in LUFS (BS.1770-4 gating), or null when the audio is shorter than one
 * 400 ms block or entirely below the −70 LUFS gate. All channels weigh 1.
 */
export function loudness(a: Audio): number | null {
  // ponytail: every channel gets weight 1; 5.1 surround channels should get 1.41.
  const seg = Math.max(1, Math.round(a.rate / 10)); // 100 ms: blocks are 4 segments, stepping 1
  const n = a.channels[0]?.length ?? 0, segs = Math.floor(n / seg);
  if (segs < 4) return null;
  const power = new Float64Array(segs);
  const [s1, s2] = kWeighting(a.rate);
  for (const c of a.channels) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
    for (let i = 0; i < segs * seg; i++) {
      const x = c[i];
      const y = s1[0] * x + s1[1] * x1 + s1[2] * x2 - s1[3] * y1 - s1[4] * y2;
      const z = s2[0] * y + s2[1] * y1 + s2[2] * y2 - s2[3] * z1 - s2[4] * z2;
      x2 = x1; x1 = x; y2 = y1; y1 = y; z2 = z1; z1 = z;
      power[(i / seg) | 0] += z * z;
    }
  }
  const blocks: number[] = [];
  for (let j = 0; j + 4 <= segs; j++) blocks.push((power[j] + power[j + 1] + power[j + 2] + power[j + 3]) / (4 * seg));
  const lufs = (p: number) => -0.691 + 10 * Math.log10(p);
  const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
  const abs = blocks.filter((p) => p > 0 && lufs(p) > -70);
  if (!abs.length) return null;
  const gate = lufs(mean(abs)) - 10;
  const rel = abs.filter((p) => lufs(p) > gate);
  return lufs(mean(rel));
}
