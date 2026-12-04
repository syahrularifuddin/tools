import { describe, expect, it } from 'vitest';
import { gifDelay, gifName, gifPlan, MAX_FRAMES } from './logic';

const base = { duration: 10, srcW: 1280, srcH: 720, start: '0', length: 2, fps: 10, width: 320 };

describe('gifDelay', () => {
  it('rounds to whole centiseconds, never below 20 ms', () => {
    expect(gifDelay(10)).toBe(100);
    expect(gifDelay(15)).toBe(70);
    expect(gifDelay(24)).toBe(40);
    expect(gifDelay(25)).toBe(40);
    expect(gifDelay(1)).toBe(1000);
    expect(gifDelay(100)).toBe(20);
  });
});

describe('gifPlan', () => {
  it('samples at the real GIF rate and scales by width', () => {
    const p = gifPlan(base);
    expect(p).toMatchObject({ start: 0, end: 2, w: 320, h: 180, delayMs: 100, realFps: 10, notes: [] });
    if ('times' in p) expect(p.times).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9]);
  });
  it('15 fps plays at 14.29 fps (7 cs) and is sampled that way', () => {
    const p = gifPlan({ ...base, fps: 15, length: 1 });
    expect(p).toMatchObject({ delayMs: 70, realFps: 14.29 });
    if ('times' in p) expect(p.times).toHaveLength(15);
  });
  it('stops at the end and never upscales', () => {
    const p = gifPlan({ ...base, duration: 1.99, srcW: 160, srcH: 120, start: '1', length: 5 });
    expect(p).toMatchObject({ start: 1, end: 1.99, w: 160, h: 120 });
    if ('notes' in p) expect(p.notes).toHaveLength(2);
    if ('times' in p) expect(p.times.at(-1)).toBeCloseTo(1.9);
  });
  it('rejects input beyond the caps', () => {
    expect(gifPlan({ ...base, duration: 0 })).toHaveProperty('error');
    expect(gifPlan({ ...base, start: 'x' })).toHaveProperty('error');
    expect(gifPlan({ ...base, start: '10' })).toHaveProperty('error');
    expect(gifPlan({ ...base, length: 0 })).toHaveProperty('error');
    expect(gifPlan({ ...base, length: 21 })).toHaveProperty('error');
    expect(gifPlan({ ...base, fps: 30 })).toHaveProperty('error');
    expect(gifPlan({ ...base, fps: 2.5 })).toHaveProperty('error');
    expect(gifPlan({ ...base, width: 1000 })).toHaveProperty('error');
    expect(gifPlan({ ...base, duration: 100, length: 20, fps: 20 })).toMatchObject({ error: `That’s 400 frames; the limit is ${MAX_FRAMES}. Lower the frame rate or the length.` });
  });
  it('names the file', () => {
    expect(gifName('cat.final.mp4')).toBe('cat.final.gif');
    expect(gifName('.webm')).toBe('video.gif');
  });
});
