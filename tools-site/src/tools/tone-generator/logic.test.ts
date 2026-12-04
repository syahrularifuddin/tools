import { describe, expect, it } from 'vitest';
import { noteToFreq, freqToNote, posToFreq, freqToPos, roundFreq, percentToGain } from './logic';

describe('notes', () => {
  it('known frequencies', () => {
    expect(noteToFreq('A4')).toBe(440);
    expect(noteToFreq('C4')).toBeCloseTo(261.6256, 4);
    expect(noteToFreq('a3')).toBeCloseTo(220, 9);
    expect(noteToFreq('C#4')).toBeCloseTo(277.1826, 4);
    expect(noteToFreq('Db4')).toBeCloseTo(277.1826, 4);
    expect(noteToFreq('F♯5')).toBeCloseTo(739.9888, 4);
    expect(noteToFreq('A0')).toBe(27.5);
  });
  it('rejects junk and out-of-range notes', () => {
    expect(noteToFreq('H4')).toBeNull();
    expect(noteToFreq('A')).toBeNull();
    expect(noteToFreq('')).toBeNull();
    expect(noteToFreq('C-1')).toBeNull(); // 8.18 Hz, below 20 Hz
  });
  it('nearest note and cents', () => {
    expect(freqToNote(440)).toEqual({ name: 'A4', cents: 0, freq: 440 });
    expect(freqToNote(261.63).name).toBe('C4');
    expect(freqToNote(445).cents).toBe(20);
    expect(freqToNote(1000).name).toBe('B5');
    expect(freqToNote(20).name).toBe('D♯0');
  });
});

describe('log scale', () => {
  it('maps the ends and the middle', () => {
    expect(posToFreq(0)).toBe(20);
    expect(posToFreq(1)).toBeCloseTo(20000, 6);
    expect(posToFreq(0.5)).toBeCloseTo(632.456, 3);
    expect(freqToPos(posToFreq(0.3))).toBeCloseTo(0.3, 12);
    expect(freqToPos(5)).toBe(0);
  });
  it('rounds by range', () => {
    expect(roundFreq(55.56)).toBe(55.6);
    expect(roundFreq(440.4)).toBe(440);
    expect(roundFreq(12345)).toBe(12350);
  });
});

describe('volume', () => {
  it('caps gain at 0.5', () => {
    expect(percentToGain(40)).toBeCloseTo(0.2, 12);
    expect(percentToGain(500)).toBe(0.5);
    expect(percentToGain(-1)).toBe(0);
    expect(percentToGain(NaN)).toBe(0);
  });
});
