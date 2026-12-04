import { describe, expect, it } from 'vitest';
import { apply, bitrates, customCrop, drawMatrix, outName, outputSize, pickMime, plan, ratioCrop, rotatedSize, timeRange, type PlanInput } from './logic';

describe('timeRange', () => {
  it('defaults to the whole video', () => expect(timeRange('', '', 12.5)).toEqual({ start: 0, end: 12.5 }));
  it('parses clock times and clamps the end', () => {
    expect(timeRange('0:05', '1:00', 30)).toEqual({ start: 5, end: 30 });
    expect(timeRange('1.5', '2', 10)).toEqual({ start: 1.5, end: 2 });
  });
  it('rejects bad ranges', () => {
    expect(timeRange('abc', '', 10)).toHaveProperty('error');
    expect(timeRange('', 'x', 10)).toHaveProperty('error');
    expect(timeRange('10', '', 10)).toHaveProperty('error');
    expect(timeRange('5', '5.05', 10)).toHaveProperty('error');
    expect(timeRange('6', '5', 10)).toHaveProperty('error');
  });
});

describe('crop', () => {
  it('centres the largest crop with a ratio', () => {
    expect(ratioCrop(1920, 1080, '1:1')).toEqual({ x: 420, y: 0, w: 1080, h: 1080 });
    expect(ratioCrop(1920, 1080, '9:16')).toEqual({ x: 656, y: 0, w: 608, h: 1080 });
    expect(ratioCrop(1080, 1920, '16:9')).toEqual({ x: 0, y: 656, w: 1080, h: 608 });
    expect(ratioCrop(160, 120, '16:9')).toEqual({ x: 0, y: 15, w: 160, h: 90 });
    expect(ratioCrop(1920, 1080, '16:9')).toEqual({ x: 0, y: 0, w: 1920, h: 1080 });
    expect(ratioCrop(100, 100, 'junk')).toEqual({ x: 0, y: 0, w: 100, h: 100 });
  });
  it('checks custom rectangles', () => {
    expect(customCrop(160, 120, { x: 10, y: 10, w: 100, h: 100 })).toEqual({ x: 10, y: 10, w: 100, h: 100 });
    expect(customCrop(160, 120, { x: 100, y: 0, w: 100, h: 100 })).toHaveProperty('error');
    expect(customCrop(160, 120, { x: -1, y: 0, w: 50, h: 50 })).toHaveProperty('error');
    expect(customCrop(160, 120, { x: 0, y: 0, w: 8, h: 50 })).toHaveProperty('error');
    expect(customCrop(160, 120, { x: NaN, y: 0, w: 50, h: 50 })).toHaveProperty('error');
  });
});

describe('sizes', () => {
  it('swaps sides for quarter turns', () => {
    expect(rotatedSize(1920, 1080, 90)).toEqual({ w: 1080, h: 1920 });
    expect(rotatedSize(1920, 1080, 270)).toEqual({ w: 1080, h: 1920 });
    expect(rotatedSize(1920, 1080, 180)).toEqual({ w: 1920, h: 1080 });
  });
  it('scales by the shorter side, never up, to even sizes', () => {
    expect(outputSize(1920, 1080, { short: 720 })).toEqual({ w: 1280, h: 720, capped: false });
    expect(outputSize(1080, 1920, { short: 720 })).toEqual({ w: 720, h: 1280, capped: false });
    expect(outputSize(160, 120, { short: 720 })).toEqual({ w: 160, h: 120, capped: false });
    expect(outputSize(1920, 1080, { width: 853 })).toEqual({ w: 854, h: 480, capped: false });
    expect(outputSize(1921, 1081, {})).toEqual({ w: 1922, h: 1082, capped: false });
    expect(outputSize(8000, 2000, {})).toEqual({ w: 4096, h: 1024, capped: true });
  });
});

describe('drawMatrix', () => {
  const corner = (rot: 0 | 90 | 180 | 270, fh = false, fv = false) => {
    const out = rotatedSize(160, 120, rot);
    const { m, dw, dh } = drawMatrix(out.w, out.h, rot, fh, fv);
    return apply(m, -dw / 2, -dh / 2).map((v) => v + 0); // where the source's top-left pixel lands
  };
  it('maps the source top-left corner for each rotation', () => {
    expect(corner(0)).toEqual([0, 0]);
    expect(corner(90)).toEqual([120, 0]); // clockwise: top-left goes to top-right
    expect(corner(180)).toEqual([160, 120]);
    expect(corner(270)).toEqual([0, 160]);
  });
  it('mirrors the output', () => {
    expect(corner(0, true)).toEqual([160, 0]);
    expect(corner(0, false, true)).toEqual([0, 120]);
    expect(corner(90, true)).toEqual([0, 0]);
  });
  it('draws the source at the pre-rotation size', () => {
    expect(drawMatrix(120, 160, 90, false, false)).toMatchObject({ dw: 160, dh: 120 });
  });
});

describe('bitrates and formats', () => {
  it('scales with pixels and clamps', () => {
    expect(bitrates(1920, 1080, 'medium')).toEqual({ video: 3_110_400, audio: 128_000 });
    expect(bitrates(1280, 720, 'low').video).toBe(691_200);
    expect(bitrates(160, 120, 'low').video).toBe(150_000);
    expect(bitrates(7680, 4320, 'high').video).toBe(25_000_000);
    expect(bitrates(100, 100, 'custom', 800).video).toBe(800_000);
  });
  it('picks the first supported MIME type', () => {
    const only = (...ok: string[]) => (t: string) => ok.includes(t);
    expect(pickMime('webm-vp9', only('video/webm;codecs=vp9'))).toBe('video/webm;codecs=vp9');
    expect(pickMime('webm-vp8', only('video/webm'))).toBe('video/webm');
    expect(pickMime('mp4', only('video/webm'))).toBeNull();
  });
  it('names outputs', () => {
    expect(outName('holiday.final.mov', 'trim', 'webm')).toBe('holiday.final-trimmed.webm');
    expect(outName('clip.webm', 'speed', 'webm', 0.5)).toBe('clip-0.5x.webm');
    expect(outName('clip', '', 'mp4')).toBe('clip-converted.mp4');
  });
});

describe('plan', () => {
  const base: PlanInput = {
    srcW: 1920, srcH: 1080, duration: 60, start: '', end: '', crop: 'none', cropRect: { x: 0, y: 0, w: 0, h: 0 },
    rotate: 0, flipH: false, flipV: false, size: 'original', width: 0, speed: 1, mute: false, quality: 'medium', kbps: 0,
  };
  it('combines trim, crop, rotation, resize and speed', () => {
    const p = plan({ ...base, start: '10', end: '20', crop: '1:1', rotate: 90, size: '720', speed: 2 });
    expect(p).toMatchObject({ start: 10, end: 20, crop: { x: 420, y: 0, w: 1080, h: 1080 }, outW: 720, outH: 720, outSeconds: 5 });
  });
  it('estimates the output size from the bitrates', () => {
    const p = plan({ ...base, mute: true, quality: 'custom', kbps: 1000 });
    expect(p).toMatchObject({ video: 1_000_000, audio: 0, estBytes: 7_500_000 });
  });
  it('notes when a resize would upscale', () => {
    const p = plan({ ...base, srcW: 160, srcH: 120, duration: 2, size: '720' });
    expect(p).toMatchObject({ outW: 160, outH: 120, notes: ['kept at the original size (no upscaling)'] });
  });
  it('rejects bad input with a message', () => {
    expect(plan({ ...base, srcW: 0 })).toHaveProperty('error');
    expect(plan({ ...base, speed: 8 })).toHaveProperty('error');
    expect(plan({ ...base, size: 'custom', width: 5 })).toHaveProperty('error');
    expect(plan({ ...base, quality: 'custom', kbps: 10 })).toHaveProperty('error');
    expect(plan({ ...base, duration: 7200 })).toHaveProperty('error'); // 2 h > 30 min real-time cap
    expect(plan({ ...base, duration: 7200, speed: 4 })).not.toHaveProperty('error');
  });
});
