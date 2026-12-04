import { describe, expect, it } from 'vitest';
import { aspect, sections, toText, utcOffset, type Snapshot } from './logic';

const snap: Snapshot = {
  userAgent: 'TestAgent/1.0', languages: ['en-US', 'id'], timeZone: 'Asia/Jakarta', tzOffsetMin: -420,
  screenW: 1440, screenH: 900, availW: 1440, availH: 875, dpr: 2, viewportW: 1280, viewportH: 720, colorDepth: 24,
  orientation: 'landscape-primary', touchPoints: 0, pointer: 'fine', hover: true, dark: false, reducedMotion: false,
  moreContrast: false, cores: 8, memoryGB: null, cookies: true, online: true, features: { WebAssembly: true, WebGPU: false },
};

describe('aspect', () => {
  it('reduces exact ratios', () => {
    expect(aspect(1920, 1080)).toBe('16:9');
    expect(aspect(1440, 900)).toBe('16:10');
    expect(aspect(1024, 768)).toBe('4:3');
  });
  it('approximates awkward sizes', () => {
    expect(aspect(1366, 768)).toBe('≈ 16:9');
    expect(aspect(390, 844)).toBe('≈ 9:19.5');
    expect(aspect(1000, 333)).toBe('3.00:1');
  });
  it('guards bad input', () => {
    expect(aspect(0, 100)).toBe('—');
    expect(aspect(NaN, 1)).toBe('—');
  });
});

describe('utcOffset', () => {
  it('flips the getTimezoneOffset sign', () => {
    expect(utcOffset(-420)).toBe('UTC+07:00');
    expect(utcOffset(0)).toBe('UTC+00:00');
    expect(utcOffset(300)).toBe('UTC−05:00');
    expect(utcOffset(-345)).toBe('UTC+05:45');
  });
});

describe('sections and text', () => {
  it('formats a snapshot', () => {
    const rows = sections(snap).flatMap((x) => x.rows);
    const get = (l: string) => rows.find((r) => r.label === l)?.value;
    expect(get('Screen size')).toBe('1440 × 900 px (16:10)');
    expect(get('Physical pixels')).toBe('2880 × 1800 px');
    expect(get('Memory')).toBe('Not reported');
    expect(get('UTC offset')).toBe('UTC+07:00');
    expect(rows.every((r) => !/undefined|NaN/.test(r.value))).toBe(true);
  });
  it('copies as plain text', () => {
    const t = toText(snap);
    expect(t).toContain('User agent: TestAgent/1.0');
    expect(t).toContain('Time zone: Asia/Jakarta');
    expect(t).toContain('WebGPU: No');
  });
});
