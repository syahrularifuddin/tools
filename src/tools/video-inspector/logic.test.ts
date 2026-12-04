import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { aspectLabel, bitrate, estimateFps, fmtBitrate, fmtTime, inspectContainer, parseMatroska, parseMp4, parseTime, sniffFormat, snapFps } from './logic';

describe('time', () => {
  it('formats', () => {
    expect(fmtTime(0)).toBe('0:00.00');
    expect(fmtTime(1.989)).toBe('0:01.99');
    expect(fmtTime(62.5, 1)).toBe('1:02.5');
    expect(fmtTime(3723.25)).toBe('1:02:03.25');
    expect(fmtTime(59.999)).toBe('1:00.00');
    expect(fmtTime(75, 0)).toBe('1:15');
    expect(fmtTime(NaN)).toBe('—');
    expect(fmtTime(-1)).toBe('—');
    expect(fmtTime(Infinity)).toBe('—');
  });
  it('parses', () => {
    expect(parseTime('90')).toBe(90);
    expect(parseTime('1.5')).toBe(1.5);
    expect(parseTime('1,5')).toBe(1.5);
    expect(parseTime('2s')).toBe(2);
    expect(parseTime('1:30')).toBe(90);
    expect(parseTime('01:02:03.5')).toBe(3723.5);
    expect(parseTime(' 0:05 ')).toBe(5);
    expect(parseTime('')).toBeNaN();
    expect(parseTime('1:75')).toBeNaN();
    expect(parseTime('abc')).toBeNaN();
    expect(parseTime('-3')).toBeNaN();
    expect(parseTime('1:2:3:4')).toBeNaN();
  });
});

describe('aspect and rates', () => {
  it('reduces ratios', () => {
    expect(aspectLabel(1920, 1080)).toBe('16:9');
    expect(aspectLabel(160, 120)).toBe('4:3');
    expect(aspectLabel(1080, 1920)).toBe('9:16');
    expect(aspectLabel(1998, 1080)).toBe('1.85:1');
    expect(aspectLabel(2560, 1080)).toBe('2.37:1');
    expect(aspectLabel(854, 480)).toBe('1.78:1');
    expect(aspectLabel(479, 853)).toBe('1:1.78');
    expect(aspectLabel(0, 10)).toBe('—');
  });
  it('snaps frame rates', () => {
    expect(snapFps(29.97)).toBe(29.97);
    expect(snapFps(30000 / 1001)).toBe(29.97);
    expect(snapFps(24.05)).toBe(24);
    expect(snapFps(27.3)).toBe(27.3);
    expect(snapFps(0)).toBeNaN();
  });
  it('estimates fps from frame times (median gap, duplicates and jitter ignored)', () => {
    const t = Array.from({ length: 20 }, (_, i) => i / 25);
    expect(estimateFps(t)).toBe(25);
    expect(estimateFps([0, 0.067, 0.133, 0.2, 0.2, 0.267, 0.333, 0.4])).toBe(15);
    expect(estimateFps([0, 1 / 30, 2 / 30, 4 / 30, 5 / 30, 6 / 30])).toBe(30); // one dropped frame
    expect(estimateFps([0, 0.1])).toBeNull();
    expect(estimateFps([])).toBeNull();
  });
  it('bitrate', () => {
    expect(bitrate(1_000_000, 8)).toBe(1_000_000);
    expect(fmtBitrate(1_000_000)).toBe('1.00 Mbit/s');
    expect(fmtBitrate(128_000)).toBe('128 kbit/s');
    expect(fmtBitrate(bitrate(10, 0))).toBe('—');
  });
});

// ---- tiny writers for synthetic containers ----
const ebml = (id: number[], body: number[]) => {
  const n = body.length; // sizes < 2^14 in these tests
  const size = n < 127 ? [0x80 | n] : [0x40 | (n >> 8), n & 0xff];
  return [...id, ...size, ...body];
};
const str = (s: string) => [...s].map((c) => c.charCodeAt(0));
const be = (v: number, n: number) => Array.from({ length: n }, (_, i) => (v >>> ((n - 1 - i) * 8)) & 0xff);
const f64 = (v: number) => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, v); return [...new Uint8Array(d.buffer)]; };
const box = (type: string, body: number[]) => [...be(body.length + 8, 4), ...str(type), ...body];

function webm(): Uint8Array {
  const header = ebml([0x1a, 0x45, 0xdf, 0xa3], ebml([0x42, 0x82], str('webm')));
  const video = ebml([0xae], [...ebml([0x83], [1]), ...ebml([0x86], str('V_VP9')), ...ebml([0x23, 0xe3, 0x83], be(40_000_000, 4)), ...ebml([0xe0], [...ebml([0xb0], be(1280, 2)), ...ebml([0xba], be(720, 2))])]);
  const audio = ebml([0xae], [...ebml([0x83], [2]), ...ebml([0x86], str('A_OPUS')), ...ebml([0xe1], [...ebml([0xb5], f64(48000)), ...ebml([0x9f], [2])])]);
  const tracks = ebml([0x16, 0x54, 0xae, 0x6b], [...video, ...audio]);
  // Segment of unknown size, like MediaRecorder writes, followed by a cluster of unknown size
  const segment = [0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, ...tracks, 0x1f, 0x43, 0xb6, 0x75, 0xff, 1, 2, 3];
  return new Uint8Array([...header, ...segment]);
}

function mp4(): Uint8Array {
  const ftyp = box('ftyp', [...str('isom'), 0, 0, 2, 0, ...str('isommp41')]);
  const visual = box('avc1', [...Array(6).fill(0), 0, 1, ...Array(16).fill(0), ...be(1920, 2), ...be(1080, 2), ...Array(50).fill(0)]);
  const sound = box('mp4a', [...Array(6).fill(0), 0, 1, ...Array(8).fill(0), ...be(2, 2), ...be(16, 2), 0, 0, 0, 0, ...be(44100, 2), 0, 0]);
  const trak = (handler: string, entry: number[], stts: number[]) => box('trak', box('mdia', [
    ...box('mdhd', [0, 0, 0, 0, ...be(0, 4), ...be(0, 4), ...be(30000, 4), ...be(0, 4), 0, 0, 0, 0]),
    ...box('hdlr', [0, 0, 0, 0, 0, 0, 0, 0, ...str(handler), ...Array(12).fill(0), 0]),
    ...box('minf', box('stbl', [...box('stsd', [0, 0, 0, 0, ...be(1, 4), ...entry]), ...box('stts', [0, 0, 0, 0, ...be(stts.length / 2, 4), ...stts.flatMap((v) => be(v, 4))])])),
  ]));
  const moov = box('moov', [...trak('vide', visual, [300, 1001]), ...trak('soun', sound, [])]);
  return new Uint8Array([...ftyp, ...box('mdat', [1, 2, 3, 4]), ...moov]);
}

describe('containers', () => {
  it('sniffs formats', () => {
    expect(sniffFormat(webm())).toBe('WebM');
    expect(sniffFormat(mp4())).toBe('MP4');
    expect(sniffFormat(new Uint8Array([...str('OggS'), 0, 0]))).toBe('Ogg');
    expect(sniffFormat(new Uint8Array(str('RIFF\0\0\0\0AVI LIST')))).toBe('AVI');
    expect(sniffFormat(new Uint8Array(str('hello world!')))).toBeNull();
    expect(sniffFormat(new Uint8Array())).toBeNull();
  });
  it('reads Matroska tracks, including unknown-size segments', () => {
    expect(parseMatroska(webm())).toEqual([
      { kind: 'video', id: 'V_VP9', codec: 'VP9', width: 1280, height: 720, fps: 25 },
      { kind: 'audio', id: 'A_OPUS', codec: 'Opus', rate: 48000, channels: 2 },
    ]);
  });
  it('reads MP4 tracks with an exact frame rate from stts', () => {
    expect(parseMp4(mp4())).toEqual([
      { kind: 'video', id: 'avc1', codec: 'H.264', width: 1920, height: 1080, fps: 29.97 },
      { kind: 'audio', id: 'mp4a', codec: 'AAC', channels: 2, rate: 44100 },
    ]);
  });
  it('survives truncated or junk input', () => {
    const w = webm();
    expect(() => parseMatroska(w.subarray(0, 40))).not.toThrow();
    expect(parseMatroska(new Uint8Array([0, 0, 0]))).toEqual([]);
    expect(parseMp4(mp4().subarray(0, 50))).toEqual([]);
  });
  it('inspects through a range reader (moov after mdat)', async () => {
    const b = mp4();
    const reads: number[] = [];
    const c = await inspectContainer(b.length, async (o, n) => { reads.push(n); return b.subarray(o, o + n); });
    expect(c?.format).toBe('MP4');
    expect(c?.tracks.map((t) => t.codec)).toEqual(['H.264', 'AAC']);
    expect(await inspectContainer(5, async () => new Uint8Array(str('hello')))).toBeNull();
  });
  it('reads the e2e fixture (MediaRecorder WebM, VP8 + Opus)', async () => {
    const b = new Uint8Array(readFileSync('e2e/fixtures/sample.webm'));
    const c = await inspectContainer(b.length, async (o, n) => b.subarray(o, o + n));
    expect(c?.format).toBe('WebM');
    expect(c?.tracks.find((t) => t.kind === 'video')).toMatchObject({ codec: 'VP8', width: 160, height: 120 });
    expect(c?.tracks.find((t) => t.kind === 'audio')).toMatchObject({ codec: 'Opus', rate: 48000 });
  });
});
