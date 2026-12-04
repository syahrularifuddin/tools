import { describe, expect, it } from 'vitest';
import { COLS, ROWS, dtmfPair, fileName, generateDtmf, goertzel, parseSequence, sequenceFrames } from './logic';

describe('DTMF pairs (ITU-T Q.23)', () => {
  it('known keys', () => {
    expect(dtmfPair('1')).toEqual([697, 1209]);
    expect(dtmfPair('5')).toEqual([770, 1336]);
    expect(dtmfPair('9')).toEqual([852, 1477]);
    expect(dtmfPair('0')).toEqual([941, 1336]);
    expect(dtmfPair('*')).toEqual([941, 1209]);
    expect(dtmfPair('#')).toEqual([941, 1477]);
    expect(dtmfPair('D')).toEqual([941, 1633]);
    expect(dtmfPair('a')).toEqual([697, 1633]);
  });
  it('rejects other characters', () => {
    expect(dtmfPair('E')).toBeNull();
    expect(dtmfPair('12')).toBeNull();
    expect(dtmfPair('')).toBeNull();
  });
});

describe('sequences', () => {
  it('parses phone-number punctuation and reports junk', () => {
    expect(parseSequence('+1 (555) 010-99#')).toEqual({ keys: '155501099#', invalid: [] });
    expect(parseSequence('12x3yx')).toEqual({ keys: '123', invalid: ['x', 'y'] });
    expect(parseSequence('abcd')).toEqual({ keys: 'ABCD', invalid: [] });
  });
  it('length is n tones plus n − 1 gaps', () => {
    const o = { toneMs: 100, gapMs: 50, rate: 8000, amp: 0.2 };
    expect(sequenceFrames(3, o)).toBe(3 * 800 + 2 * 400);
    expect(generateDtmf('123', o).channels[0].length).toBe(3200);
    expect(generateDtmf('', o).channels[0].length).toBe(0);
  });
});

describe('generated tones', () => {
  it("a '1' peaks at 697 and 1209 Hz", () => {
    const rate = 8000;
    const x = generateDtmf('1', { toneMs: 200, gapMs: 0, rate, amp: 0.4 }).channels[0];
    const power = (f: number) => goertzel(x, rate, f);
    const others = [...ROWS, ...COLS].filter((f) => f !== 697 && f !== 1209).map(power);
    expect(power(697)).toBeGreaterThan(100 * Math.max(...others));
    expect(power(1209)).toBeGreaterThan(100 * Math.max(...others));
    expect(Math.max(...x.map(Math.abs))).toBeLessThanOrEqual(0.4 + 1e-6);
  });
  it('names the file safely', () => {
    expect(fileName('123')).toBe('dtmf-123.wav');
    expect(fileName('*0#')).toBe('dtmf-star0hash.wav');
    expect(fileName('')).toBe('dtmf-tones.wav');
  });
});
