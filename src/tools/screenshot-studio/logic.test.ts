import { describe, expect, it } from 'vitest';
import { barButtons, deviceLayout, scene, shadowFor, unit } from './logic';

describe('unit', () => {
  it('is 1 % of the width within 4–80 px', () => {
    expect(unit(96)).toBe(4);
    expect(unit(1440)).toBe(14.4);
    expect(unit(20000)).toBe(80);
  });
});

describe('deviceLayout: windows', () => {
  it('macOS adds a title bar above an unscaled screenshot', () => {
    const d = deviceLayout('macos', 96, 64, 12);
    expect([d.W, d.H, d.bar]).toEqual([96, 75, 11]);
    expect(d.screen).toEqual({ x: 0, y: 11, w: 96, h: 64, r: 0 });
    expect(d.body).toEqual({ x: 0, y: 0, w: 96, h: 75, r: 12 });
  });
  it('bar heights scale with the width', () => {
    expect(deviceLayout('browser', 1440, 900).bar).toBe(60);
    expect(deviceLayout('windows', 1440, 900).bar).toBe(43);
  });
  it('no chrome rounds the screenshot itself', () => {
    const d = deviceLayout('none', 96, 64, 12);
    expect([d.W, d.H, d.bar, d.screen.r]).toEqual([96, 64, 0, 12]);
    expect(deviceLayout('none', 96, 64, 0).screen.r).toBe(0);
  });
  it('clamps junk corner values', () => {
    expect(deviceLayout('macos', 96, 64, NaN).body.r).toBe(0);
    expect(deviceLayout('macos', 96, 64, 999).body.r).toBe(40);
  });
});

describe('deviceLayout: devices', () => {
  it('phone wraps a bezel and side buttons around the screen', () => {
    const d = deviceLayout('phone', 96, 64);
    expect([d.W, d.H]).toEqual([104, 70]);
    expect(d.body).toEqual({ x: 1, y: 0, w: 102, h: 70, r: 11 });
    expect(d.screen).toEqual({ x: 4, y: 3, w: 96, h: 64, r: 8 });
  });
  it('phone at a real screenshot size', () => {
    const d = deviceLayout('phone', 1170, 2532);
    expect([d.W, d.H]).toEqual([1302, 2626]);
    expect(d.screen).toEqual({ x: 66, y: 47, w: 1170, h: 2532, r: 152 });
  });
  it('laptop puts the lid on a wider base', () => {
    const d = deviceLayout('laptop', 96, 64);
    expect([d.W, d.H]).toEqual([118, 76]);
    expect(d.body).toEqual({ x: 8, y: 0, w: 102, h: 72, r: 2 });
    expect(d.screen).toEqual({ x: 11, y: 3, w: 96, h: 64, r: 0 });
    expect(d.base).toEqual({ x: 0, y: 72, w: 118, h: 4, r: 2 });
  });
  it('laptop at 1440 × 900', () => {
    const d = deviceLayout('laptop', 1440, 900);
    expect([d.W, d.H, d.body.x, d.screen.y]).toEqual([1754, 1054, 121, 36]);
  });
  it('screen always keeps the screenshot size', () => {
    for (const k of ['none', 'macos', 'windows', 'browser', 'phone', 'laptop'] as const) {
      const d = deviceLayout(k, 333, 777);
      expect([d.screen.w, d.screen.h]).toEqual([333, 777]);
      expect(d.screen.x + d.screen.w).toBeLessThanOrEqual(d.W);
      expect(d.screen.y + d.screen.h).toBeLessThanOrEqual(d.H);
    }
  });
});

describe('scene and shadow', () => {
  it('pads by a share of the long side', () => {
    expect(scene({ W: 96, H: 75 }, 8)).toEqual({ pad: 8, W: 112, H: 91 });
    expect(scene({ W: 100, H: 50 }, 0)).toEqual({ pad: 0, W: 100, H: 50 });
    expect(scene({ W: 100, H: 50 }, 100).pad).toBe(40);
    expect(scene({ W: 100, H: 50 }, NaN).pad).toBe(0);
  });
  it('shadow grows with strength and size', () => {
    expect(shadowFor({ W: 1000, H: 500 }, 100)).toEqual({ blur: 60, offsetY: 21 });
    expect(shadowFor({ W: 1000, H: 500 }, 50)).toEqual({ blur: 30, offsetY: 11 });
    expect(shadowFor({ W: 1000, H: 500 }, 0)).toEqual({ blur: 0, offsetY: 0 });
  });
});

describe('barButtons', () => {
  it('macOS dots sit on the left, 2 units apart', () => {
    expect(barButtons('macos', 96, 11, 4)).toEqual([{ x: 6.4, y: 5.5 }, { x: 14.4, y: 5.5 }, { x: 22.4, y: 5.5 }]);
  });
  it('Windows buttons fill cells from the right edge', () => {
    const b = barButtons('windows', 1440, 43, 14.4);
    expect(b.map((p) => p.x)).toEqual([expect.closeTo(1281.6, 6), expect.closeTo(1344.96, 6), expect.closeTo(1408.32, 6)]);
  });
});
