import { describe, expect, it } from 'vitest';
import { wavBytes } from './audio';
import {
  encodeWav, decodeWav, wavFormat, sniffRate, peak, rms, toDb, fmtDb, fmtTime, parseTime, peaks, silentRegions, removeSilence,
  mapChannels, fade, curveGain, normalizeGain, resampleChannel, changeSpeed, convertRate, render, NEUTRAL, frames, duration, cut, slice,
  type Audio,
} from './logic';

const sine = (f: number, rate: number, secs: number, amp = 1) =>
  Float32Array.from({ length: Math.round(rate * secs) }, (_, i) => amp * Math.sin((2 * Math.PI * f * i) / rate));
const mono = (c: Float32Array, rate = 8000): Audio => ({ rate, channels: [c] });
const str = (b: Uint8Array, p: number) => String.fromCharCode(...b.subarray(p, p + 4));
const zeroCrossHz = (c: Float32Array, rate: number) => {
  let z = 0;
  for (let i = 1; i < c.length; i++) if ((c[i - 1] < 0) !== (c[i] < 0)) z++;
  return (z / 2) / (c.length / rate);
};

describe('WAV writer', () => {
  it('writes a canonical 44-byte header', () => {
    const b = encodeWav({ rate: 44100, channels: [new Float32Array(10), new Float32Array(10)] }, '16');
    const v = new DataView(b.buffer);
    expect(b.length).toBe(44 + 10 * 2 * 2);
    expect([str(b, 0), str(b, 8), str(b, 12), str(b, 36)]).toEqual(['RIFF', 'WAVE', 'fmt ', 'data']);
    expect(v.getUint32(4, true)).toBe(36 + 40);
    expect(v.getUint32(16, true)).toBe(16);
    expect(v.getUint16(20, true)).toBe(1); // PCM
    expect(v.getUint16(22, true)).toBe(2);
    expect(v.getUint32(24, true)).toBe(44100);
    expect(v.getUint32(28, true)).toBe(44100 * 4); // byte rate
    expect(v.getUint16(32, true)).toBe(4); // block align
    expect(v.getUint16(34, true)).toBe(16);
    expect(v.getUint32(40, true)).toBe(40);
  });
  it('24-bit and float headers', () => {
    const a = mono(new Float32Array([0.5, -1]), 48000);
    const b24 = encodeWav(a, '24'), f32 = encodeWav(a, '32f');
    expect(new DataView(b24.buffer).getUint16(34, true)).toBe(24);
    expect(new DataView(b24.buffer).getUint16(32, true)).toBe(3);
    expect(b24.length).toBe(44 + 6);
    expect(new DataView(f32.buffer).getUint16(20, true)).toBe(3); // IEEE float
    expect(new DataView(f32.buffer).getFloat32(44, true)).toBe(0.5);
  });
  it('PCM sample bytes: full scale, clipping, negative 24-bit', () => {
    const b = encodeWav(mono(new Float32Array([1, -1, 2, 0])), '16');
    const v = new DataView(b.buffer);
    expect([v.getInt16(44, true), v.getInt16(46, true), v.getInt16(48, true), v.getInt16(50, true)]).toEqual([32767, -32767, 32767, 0]);
    const b24 = encodeWav(mono(new Float32Array([-1])), '24');
    expect([...b24.subarray(44)]).toEqual([0x01, 0x00, 0x80]); // −8388607 little-endian
  });
});

describe('WAV reader', () => {
  it('round-trips 16, 24 and float', () => {
    const src: Audio = { rate: 22050, channels: [sine(440, 22050, 0.05, 0.5), sine(660, 22050, 0.05, 0.25)] };
    for (const [bits, tol] of [['16', 1 / 32767], ['24', 1 / 8388607], ['32f', 1e-7]] as const) {
      const back = decodeWav(encodeWav(src, bits));
      expect(back.rate).toBe(22050);
      expect(back.channels.length).toBe(2);
      expect(frames(back)).toBe(frames(src));
      for (let c = 0; c < 2; c++) for (let i = 0; i < 50; i++) expect(Math.abs(back.channels[c][i] - src.channels[c][i])).toBeLessThanOrEqual(tol);
    }
  });
  it('skips unknown chunks and reads 8-bit', () => {
    const b = new Uint8Array(44 + 10 + 2);
    const v = new DataView(b.buffer);
    b.set([...'RIFF'].map((c) => c.charCodeAt(0)), 0); b.set([...'WAVE'].map((c) => c.charCodeAt(0)), 8);
    b.set([...'LIST'].map((c) => c.charCodeAt(0)), 12); v.setUint32(16, 1, true); // odd size → padded to 2
    let p = 22;
    b.set([...'fmt '].map((c) => c.charCodeAt(0)), p); v.setUint32(p + 4, 16, true); v.setUint16(p + 8, 1, true); v.setUint16(p + 10, 1, true);
    v.setUint32(p + 12, 8000, true); v.setUint16(p + 22, 8, true); p += 24;
    b.set([...'data'].map((c) => c.charCodeAt(0)), p); v.setUint32(p + 4, 2, true); b[p + 8] = 255; b[p + 9] = 0;
    const a = decodeWav(b.subarray(0, p + 10));
    expect(wavFormat(b).bits).toBe(8);
    expect([...a.channels[0]]).toEqual([127 / 128, -1]);
  });
  it('rejects junk', () => {
    expect(() => decodeWav(new TextEncoder().encode('hello world, not audio'))).toThrow(/not a WAV/);
  });
});

describe('sniffRate', () => {
  it('reads FLAC, Ogg Vorbis/Opus and MP3 headers', () => {
    const flac = new Uint8Array(40); flac.set([0x66, 0x4c, 0x61, 0x43]);
    // 44100 = 0x0AC44 → 20 bits at byte 18
    flac[18] = 0x0a; flac[19] = 0xc4; flac[20] = 0x40;
    expect(sniffRate(flac)).toBe(44100);
    const ogg = new Uint8Array(80); ogg.set([...'OggS'].map((c) => c.charCodeAt(0)));
    ogg.set([1, ...[...'vorbis'].map((c) => c.charCodeAt(0))], 28); new DataView(ogg.buffer).setUint32(28 + 12, 32000, true);
    expect(sniffRate(ogg)).toBe(32000);
    const opus = new Uint8Array(80); opus.set([...'OggS'].map((c) => c.charCodeAt(0))); opus.set([...'OpusHead'].map((c) => c.charCodeAt(0)), 28);
    expect(sniffRate(opus)).toBe(48000);
    expect(sniffRate(new Uint8Array([0xff, 0xfb, 0x90, 0x44]))).toBe(44100); // MPEG-1 layer III, 128 kbps
    expect(sniffRate(new Uint8Array([0xff, 0xf3, 0x84, 0x44]))).toBe(24000); // MPEG-2
    expect(sniffRate(new Uint8Array(16))).toBeNull();
  });
});

describe('levels', () => {
  it('peak and RMS of known signals', () => {
    const a = mono(sine(1000, 48000, 1, 0.5), 48000);
    expect(peak(a)).toBeCloseTo(0.5, 4);
    expect(toDb(peak(a))).toBeCloseTo(-6.02, 2);
    expect(rms(a)).toBeCloseTo(0.5 / Math.SQRT2, 5);
    expect(toDb(rms(mono(sine(1000, 48000, 1))))).toBeCloseTo(-3.01, 2);
    expect(rms(mono(new Float32Array([1, -1, 1, -1])))).toBe(1);
  });
  it('formats silence without Infinity', () => {
    expect(fmtDb(0)).toBe('−∞ dBFS');
    expect(fmtDb(0.5)).toBe('−6.0 dBFS');
    expect(fmtDb(1)).toBe('0.0 dBFS');
  });
  it('waveform columns hold min and max', () => {
    const p = peaks(mono(new Float32Array([0, 1, -1, 0.5, 0.25, -0.25])), 2);
    expect([...p]).toEqual([-1, 1, -0.25, 0.5]);
    expect([...peaks(mono(new Float32Array([0.5])), 2)]).toEqual([0.5, 0.5, 0.5, 0.5]);
  });
});

describe('time', () => {
  it('formats and parses', () => {
    expect(fmtTime(0)).toBe('0:00.00');
    expect(fmtTime(62.345)).toBe('1:02.35');
    expect(fmtTime(3723.4)).toBe('1:02:03.40');
    expect(fmtTime(NaN)).toBe('0:00.00');
    expect(parseTime('1:02.5')).toBe(62.5);
    expect(parseTime('62.5')).toBe(62.5);
    expect(parseTime('.5')).toBe(0.5);
    expect(parseTime('1:00:00')).toBe(3600);
    expect(parseTime('abc')).toBeNaN();
    expect(parseTime('')).toBeNaN();
  });
});

describe('silence', () => {
  // 0.2 s silence, 0.6 s tone, 0.2 s silence at 10 kHz (blocks of 100 samples line up)
  const rate = 10000;
  const c = new Float32Array(rate);
  c.set(sine(500, rate, 0.6, 0.5), 2000);
  const a = mono(c, rate);
  it('finds the boundaries', () => {
    expect(silentRegions(a, -40, 0.1)).toEqual([[0, 2000], [8000, 10000]]);
    expect(silentRegions(a, -40, 0.3)).toEqual([]);
  });
  it('a gap in the middle is shortened to the pause kept', () => {
    const g = new Float32Array(rate);
    g.set(sine(500, rate, 0.3, 0.5)); g.set(sine(500, rate, 0.3, 0.5), 7000);
    expect(silentRegions(mono(g, rate), -40, 0.1)).toEqual([[3000, 7000]]);
    const r = removeSilence(mono(g, rate), -40, 0.1, 0.1);
    expect(frames(r.audio)).toBe(6000 + 1000);
    expect(r.removed).toBeCloseTo(0.3, 6);
  });
  it('removes leading and trailing silence entirely; all-silent audio is left alone', () => {
    const r = removeSilence(a, -40, 0.1, 0.1);
    expect(frames(r.audio)).toBe(6000);
    expect(r.count).toBe(2);
    expect(frames(removeSilence(mono(new Float32Array(500), rate), -40, 0.01, 0).audio)).toBe(500);
  });
});

describe('edits', () => {
  it('channels', () => {
    const st: Audio = { rate: 8000, channels: [new Float32Array([1, 0]), new Float32Array([0, 1])] };
    expect([...mapChannels(st, 'mix').channels[0]]).toEqual([0.5, 0.5]);
    expect([...mapChannels(st, 'right').channels[0]]).toEqual([0, 1]);
    expect([...mapChannels(st, 'swap').channels[0]]).toEqual([0, 1]);
    expect(mapChannels(mono(new Float32Array([1])), 'swap').channels.length).toBe(1);
  });
  it('fade curves and fades', () => {
    expect(curveGain(0.5, 'linear')).toBe(0.5);
    expect(curveGain(0.5, 'power')).toBeCloseTo(Math.SQRT1_2, 12);
    expect(curveGain(0.5, 'exp')).toBe(0.125);
    const f = fade(mono(new Float32Array(10).fill(1), 10), 0.4, 0.2, 'linear').channels[0];
    expect([...f]).toEqual([0, 0.25, 0.5, 0.75, 1, 1, 1, 1, 0.5, 0]);
  });
  it('normalize', () => {
    const a = mono(sine(100, 8000, 1, 0.25));
    expect(toDb(normalizeGain(a, 'peak', -1).gain * 0.25)).toBeCloseTo(-1, 3);
    const r = normalizeGain(a, 'rms', -1);
    expect(r.limited).toBe(true);
    expect(r.gain * peak(a)).toBeCloseTo(1, 6);
    expect(normalizeGain(mono(new Float32Array(4)), 'peak', -1)).toEqual({ gain: 1, limited: false });
  });
  it('cut and slice', () => {
    const a = mono(new Float32Array([0, 1, 2, 3, 4]));
    expect([...cut(a, 1, 3).channels[0]]).toEqual([0, 3, 4]);
    expect([...slice(a, 1, 3).channels[0]]).toEqual([1, 2]);
  });
});

describe('resampling', () => {
  it('speed changes length and pitch together', () => {
    const a = mono(sine(440, 8000, 1, 0.5));
    const fast = changeSpeed(a, 2);
    expect(frames(fast)).toBe(4000);
    expect(zeroCrossHz(fast.channels[0], 8000)).toBeCloseTo(880, -1);
    const slow = changeSpeed(a, 0.5);
    expect(duration(slow)).toBe(2);
    expect(zeroCrossHz(slow.channels[0], 8000)).toBeCloseTo(220, -1);
  });
  it('keeps a constant signal constant (normalised kernel) and passes step 1 through', () => {
    const y = resampleChannel(new Float32Array(100).fill(0.3), 1.37);
    for (const v of y.subarray(5, -5)) expect(v).toBeCloseTo(0.3, 6);
    expect([...resampleChannel(new Float32Array([1, 2, 3]), 1)]).toEqual([1, 2, 3]);
  });
  it('converts the rate without changing pitch', () => {
    const b = convertRate(mono(sine(440, 22050, 1, 0.5), 22050), 44100);
    expect(b.rate).toBe(44100);
    expect(frames(b)).toBe(44100);
    expect(zeroCrossHz(b.channels[0], 44100)).toBeCloseTo(440, -1);
  });
});

describe('render pipeline', () => {
  const a: Audio = { rate: 1000, channels: [new Float32Array(1000).fill(0.5), new Float32Array(1000).fill(-0.5)] };
  it('neutral options give the same audio', () => {
    expect(render(a, NEUTRAL).audio).toBe(a);
  });
  it('trim keep/cut and gain', () => {
    expect(frames(render(a, { ...NEUTRAL, trim: 'keep', start: 0.2, end: 0.5 }).audio)).toBe(300);
    expect(frames(render(a, { ...NEUTRAL, trim: 'cut', start: 0.2, end: 0.5 }).audio)).toBe(700);
    expect(frames(render(a, { ...NEUTRAL, trim: 'keep', start: 0.5, end: Infinity }).audio)).toBe(500);
    const loud = render(a, { ...NEUTRAL, gainDb: 6.0206 });
    expect(loud.audio.channels[0][0]).toBeCloseTo(1, 4);
    expect(render(a, { ...NEUTRAL, gainDb: 12 }).clipped).toBe(true);
  });
  it('normalize reports the gain; reverse and mono compose', () => {
    const r = render(a, { ...NEUTRAL, normalize: { mode: 'peak', target: 0 } });
    expect(r.notes[0]).toBe('Normalized by +6.0 dB.');
    const m = render({ rate: 1000, channels: [Float32Array.from([1, 2, 3]), Float32Array.from([3, 2, 1])] }, { ...NEUTRAL, channels: 'left', reverse: true });
    expect([...m.audio.channels[0]]).toEqual([3, 2, 1]);
  });
  it('never changes the source, even when later steps work in place', () => {
    const src: Audio = { rate: 1000, channels: [Float32Array.from([0.1, 0.2, 0.3, 0.4]), Float32Array.from([0.4, 0.3, 0.2, 0.1]), Float32Array.from([0.5, 0.5, 0.5, 0.5])] };
    const before = src.channels.map((c) => [...c]);
    for (const o of [
      { ...NEUTRAL, gainDb: 6, reverse: true, fadeIn: 0.002, fadeOut: 0.002 },
      { ...NEUTRAL, channels: 'swap' as const, gainDb: -6, normalize: { mode: 'peak' as const, target: -1 }, reverse: true },
      { ...NEUTRAL, trim: 'keep' as const, start: 0, end: 0.003, gainDb: 3 },
    ]) render(src, o);
    expect(src.channels.map((c) => [...c])).toEqual(before);
    const r = render(src, { ...NEUTRAL, channels: 'swap', gainDb: 6.0206 }).audio;
    expect(r.channels[0][0]).toBeCloseTo(0.8, 4);
    expect(r.channels[2]).not.toBe(src.channels[2]);
  });
});

describe('wavBytes', () => {
  it('matches what encodeWav writes', () => {
    const a: Audio = { rate: 8000, channels: [new Float32Array(37), new Float32Array(37)] };
    for (const b of ['16', '24', '32f'] as const) expect(wavBytes(a, b)).toBe(encodeWav(a, b).length);
  });
});
