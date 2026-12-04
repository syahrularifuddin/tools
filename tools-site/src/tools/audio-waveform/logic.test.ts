import { describe, expect, it } from 'vitest';
import { columns, safeColor, validate, waveformSvg, type WaveOpts } from './logic';

const base: WaveOpts = { width: 100, height: 40, style: 'bars', bar: 3, gap: 1, color: '#ff0000', background: null, normalize: false };
const flat = (cols: number, lo: number, hi: number) => Float32Array.from({ length: cols * 2 }, (_, i) => (i % 2 ? hi : lo));

describe('columns', () => {
  it('fits bars and gaps into the width', () => {
    expect(columns(base)).toBe(25); // (100 + 1) / 4
    expect(columns({ ...base, bar: 2, gap: 0 })).toBe(50);
    expect(columns({ ...base, style: 'wave' })).toBe(100);
  });
});

describe('waveformSvg', () => {
  it('bars: one rect per column, height from the larger of |min| and |max|', () => {
    const svg = waveformSvg(flat(25, -0.25, 0.5), base);
    expect(svg.match(/<rect /g)).toHaveLength(25);
    expect(svg).toContain('x="96" y="10" width="3" height="20"'); // last bar: 24 × 4; 0.5 × 40 tall, centred
    expect(svg).toContain('width="100" height="40" viewBox="0 0 100 40"');
    expect(svg).toContain('fill="#ff0000"');
  });
  it('normalize scales the loudest peak to full height', () => {
    expect(waveformSvg(flat(25, -0.25, 0.5), { ...base, normalize: true })).toContain('y="0" width="3" height="40"');
  });
  it('silence still draws a 1 px line; values over full scale are clipped', () => {
    expect(waveformSvg(flat(1, 0, 0), base)).toContain('height="1"');
    expect(waveformSvg(flat(1, -3, 3), base)).toContain('y="0" width="3" height="40"');
  });
  it('wave and line styles draw a closed envelope path', () => {
    const wave = waveformSvg(flat(2, -1, 1), { ...base, width: 2, style: 'wave' });
    expect(wave).toContain('<path d="M0.5 0L1.5 0L1.5 40L0.5 40Z" fill="#ff0000"/>');
    expect(waveformSvg(flat(2, -1, 1), { ...base, width: 2, style: 'line' })).toContain('fill="none" stroke="#ff0000"');
  });
  it('background rect only when set; colours are sanitised', () => {
    expect(waveformSvg(flat(1, 0, 0), base)).not.toContain('<rect width');
    expect(waveformSvg(flat(1, 0, 0), { ...base, background: '#FFFFFF' })).toContain('<rect width="100" height="40" fill="#ffffff"/>');
    const evil = waveformSvg(flat(1, 0, 0), { ...base, color: '"/><script>x</script>' });
    expect(evil).not.toContain('script');
    expect(safeColor('#abc', '#000000')).toBe('#000000');
  });
});

describe('validate', () => {
  it('checks ranges and whole numbers', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, width: 10 })).toMatch(/Width/);
    expect(validate({ ...base, height: 20.5 })).toMatch(/Height/);
    expect(validate({ ...base, gap: NaN })).toMatch(/Gap/);
  });
});
