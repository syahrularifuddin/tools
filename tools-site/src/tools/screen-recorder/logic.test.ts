import { describe, expect, it } from 'vitest';
import { extFor, fmtClock, levelFromSamples, pickMime, recordingName } from './logic';

describe('fmtClock', () => {
  it('formats minutes and seconds', () => {
    expect(fmtClock(0)).toBe('0:00');
    expect(fmtClock(7_999)).toBe('0:07');
    expect(fmtClock(725_000)).toBe('12:05');
  });
  it('adds hours', () => expect(fmtClock(3_723_000)).toBe('1:02:03'));
  it('treats junk as zero', () => {
    expect(fmtClock(-5)).toBe('0:00');
    expect(fmtClock(NaN)).toBe('0:00');
  });
});

describe('recordingName', () => {
  const d = new Date(2026, 11, 4, 9, 5);
  it('uses local date and time', () => {
    expect(recordingName('screen', d, 'webm')).toBe('screen-recording-2026-12-04-0905.webm');
    expect(recordingName('camera', d, 'mp4')).toBe('webcam-recording-2026-12-04-0905.mp4');
    expect(recordingName('mic', d, 'wav')).toBe('voice-recording-2026-12-04-0905.wav');
  });
});

describe('pickMime', () => {
  it('prefers VP9 for video', () => expect(pickMime('screen', () => true)).toBe('video/webm;codecs=vp9,opus'));
  it('falls back in order', () => {
    expect(pickMime('camera', (t) => t === 'video/webm')).toBe('video/webm');
    expect(pickMime('camera', (t) => t === 'video/mp4')).toBe('video/mp4');
    expect(pickMime('mic', (t) => t.startsWith('audio/mp4'))).toBe('audio/mp4');
  });
  it('returns empty when nothing is supported or the check throws', () => {
    expect(pickMime('mic', () => false)).toBe('');
    expect(pickMime('screen', () => { throw new Error('x'); })).toBe('');
  });
});

describe('extFor', () => {
  it('maps containers', () => {
    expect(extFor('video/webm;codecs=vp9,opus', 'screen')).toBe('webm');
    expect(extFor('video/mp4', 'camera')).toBe('mp4');
    expect(extFor('audio/mp4', 'mic')).toBe('m4a');
    expect(extFor('audio/ogg;codecs=opus', 'mic')).toBe('ogg');
    expect(extFor('', 'mic')).toBe('webm');
  });
});

describe('levelFromSamples', () => {
  it('is 0 for silence and empty input', () => {
    expect(levelFromSamples(new Float32Array(128))).toBe(0);
    expect(levelFromSamples([])).toBe(0);
  });
  it('is 1 for a full-scale square wave', () => expect(levelFromSamples([1, -1, 1, -1])).toBe(1));
  it('maps −30 dBFS to the middle', () => {
    const a = 10 ** (-30 / 20);
    expect(levelFromSamples([a, -a, a, -a])).toBeCloseTo(0.5, 6);
  });
  it('clamps below −60 dBFS to 0', () => expect(levelFromSamples([1e-5, -1e-5])).toBe(0));
});
