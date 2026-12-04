import { describe, expect, it } from 'vitest';
import { channelStats, kWeighting, loudness, sniffFormat } from './logic';
import { encodeWav, fmtDb, toDb } from '../audio-editor/logic';

const sine = (f: number, amp: number, rate: number, secs: number) =>
  Float32Array.from({ length: Math.round(rate * secs) }, (_, i) => amp * Math.sin((2 * Math.PI * f * i) / rate));

describe('channel statistics', () => {
  it('full-scale sine: peak 0 dBFS, RMS −3.01 dBFS, no DC', () => {
    const s = channelStats(sine(1000, 1, 48000, 1));
    expect(toDb(s.peak)).toBeCloseTo(0, 3);
    expect(toDb(s.rms)).toBeCloseTo(-3.0103, 3);
    expect(Math.abs(s.dc)).toBeLessThan(1e-6);
    expect(s.clipped).toBeGreaterThan(0);
  });
  it('half-amplitude sine peaks at −6.0 dBFS; DC offset is the mean', () => {
    expect(fmtDb(channelStats(sine(440, 0.5, 22050, 1)).peak)).toBe('−6.0 dBFS');
    expect(channelStats(new Float32Array([0.25, 0.25, 0.25])).dc).toBeCloseTo(0.25, 6);
  });
  it('silence: zero peak shows as −∞, never Infinity', () => {
    const s = channelStats(new Float32Array(100));
    expect(s.peak).toBe(0);
    expect(fmtDb(s.rms)).toBe('−∞ dBFS');
    expect(channelStats(new Float32Array(0)).rms).toBe(0);
  });
});

describe('loudness (BS.1770)', () => {
  it('K-weighting at 48 kHz matches the published coefficients', () => {
    const [shelf, hp] = kWeighting(48000);
    expect(shelf[0]).toBeCloseTo(1.53512485958697, 8);
    expect(shelf[3]).toBeCloseTo(-1.69065929318241, 8);
    expect(shelf[4]).toBeCloseTo(0.73248077421585, 8);
    expect(hp[3]).toBeCloseTo(-1.99004745483398, 8);
    expect(hp[4]).toBeCloseTo(0.99007225036621, 8);
  });
  it('1 kHz full-scale sine on one channel ≈ −3.01 LUFS, at 48 and 44.1 kHz', () => {
    expect(loudness({ rate: 48000, channels: [sine(1000, 1, 48000, 3)] })!).toBeCloseTo(-3.01, 1);
    expect(loudness({ rate: 44100, channels: [sine(1000, 1, 44100, 3)] })!).toBeCloseTo(-3.01, 1);
  });
  it('stereo is 3 dB louder than the same signal on one channel; −20 dB lowers it by 20', () => {
    const s = sine(1000, 1, 48000, 2), q = sine(1000, 0.1, 48000, 2);
    expect(loudness({ rate: 48000, channels: [s, s] })!).toBeCloseTo(0, 1);
    expect(loudness({ rate: 48000, channels: [q] })!).toBeCloseTo(-23.01, 1);
  });
  it('gating ignores silence; too short or silent gives null', () => {
    const tone = sine(1000, 1, 48000, 2), padded = new Float32Array(48000 * 6);
    padded.set(tone, 48000 * 2);
    // Ungated, 2 s of tone in 6 s would read −7.8; gating drops the silent blocks (edge blocks still count).
    const l = loudness({ rate: 48000, channels: [padded] })!;
    expect(l).toBeGreaterThan(-4);
    expect(l).toBeLessThan(-3);
    expect(loudness({ rate: 48000, channels: [new Float32Array(48000)] })).toBeNull();
    expect(loudness({ rate: 48000, channels: [sine(1000, 1, 48000, 0.3)] })).toBeNull();
  });
});

describe('format sniffing', () => {
  const bytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  it('WAV with codec and depth', () => {
    const a = { rate: 8000, channels: [new Float32Array(10)] };
    expect(sniffFormat(encodeWav(a, '24'))).toBe('WAV (PCM 24-bit)');
    expect(sniffFormat(encodeWav(a, '32f'))).toBe('WAV (32-bit float)');
  });
  it('other containers by magic bytes', () => {
    expect(sniffFormat(bytes('fLaC\0\0\0\x22'))).toBe('FLAC');
    expect(sniffFormat(bytes('OggS\0\x02xxxxxxxxxxxxxxxxxxxxxx\x01vorbis'))).toBe('Ogg Vorbis');
    expect(sniffFormat(bytes('OggS\0\x02xxxxxxxxxxxxxxxxxxxxxxOpusHead'))).toBe('Ogg Opus');
    expect(sniffFormat(bytes('ID3\x04\0\0\0\0\0\0'))).toBe('MP3');
    expect(sniffFormat(Uint8Array.of(0xff, 0xfb, 0x90, 0x00))).toBe('MP3');
    expect(sniffFormat(Uint8Array.of(0xff, 0xf1, 0x50, 0x80))).toBe('AAC (ADTS)');
    expect(sniffFormat(bytes('\0\0\0\x20ftypM4A '))).toBe('MP4 / M4A (usually AAC)');
    expect(sniffFormat(Uint8Array.of(0x1a, 0x45, 0xdf, 0xa3))).toBe('WebM / Matroska');
    expect(sniffFormat(bytes('FORM\0\0\0\0AIFF'))).toBe('AIFF');
    expect(sniffFormat(bytes('junk'), 'audio/x-foo')).toBe('X-FOO');
    expect(sniffFormat(bytes('junk'))).toBe('Unknown');
  });
});
