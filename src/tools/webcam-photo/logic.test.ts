import { describe, expect, it } from 'vitest';
import { captureSize, countdownLeft, photoName } from './logic';

describe('photoName', () => {
  const d = new Date(2026, 0, 2, 3, 4, 5);
  it('stamps local time to the second', () => expect(photoName(d, 'png')).toBe('photo-2026-01-02-030405.png'));
  it('numbers bursts', () => expect(photoName(d, 'jpg', 3)).toBe('photo-2026-01-02-030405-3.jpg'));
});

describe('countdownLeft', () => {
  it('counts 3, 2, 1, 0', () => {
    expect(countdownLeft(1000, 1000, 3)).toBe(3);
    expect(countdownLeft(1000, 1001, 3)).toBe(3);
    expect(countdownLeft(1000, 2000, 3)).toBe(2);
    expect(countdownLeft(1000, 3500, 3)).toBe(1);
    expect(countdownLeft(1000, 4000, 3)).toBe(0);
    expect(countdownLeft(1000, 9000, 3)).toBe(0);
  });
  it('is 0 with no countdown or junk', () => {
    expect(countdownLeft(0, 0, 0)).toBe(0);
    expect(countdownLeft(0, 0, NaN)).toBe(0);
  });
});

describe('captureSize', () => {
  it('keeps normal frames', () => expect(captureSize(1280, 720)).toEqual({ w: 1280, h: 720 }));
  it('scales huge frames down', () => expect(captureSize(8192, 4096)).toEqual({ w: 4096, h: 2048 }));
  it('is null before the camera reports a size', () => {
    expect(captureSize(0, 0)).toBeNull();
    expect(captureSize(NaN, 720)).toBeNull();
  });
});
