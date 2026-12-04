import { describe, expect, it } from 'vitest';
import { tickSeconds, advance, kindOf, dueTicks, tapBpm, clampBpm, type Pos } from './logic';

describe('metronome', () => {
  it('tick spacing', () => {
    expect(tickSeconds(120)).toBe(0.5);
    expect(tickSeconds(60, 4)).toBe(0.25);
    expect(tickSeconds(90, 3)).toBeCloseTo(0.2222222, 6);
    expect(tickSeconds(1000)).toBeCloseTo(60 / 260, 12); // clamped
    expect(clampBpm(NaN)).toBe(120);
  });

  it('walks through a 3/4 bar with eighth notes', () => {
    let p: Pos = { beat: 0, sub: 0 };
    const seq: string[] = [];
    for (let i = 0; i < 7; i++) { seq.push(`${p.beat}.${p.sub}:${kindOf(p, true)}`); p = advance(p, 3, 2); }
    expect(seq).toEqual(['0.0:accent', '0.1:sub', '1.0:beat', '1.1:sub', '2.0:beat', '2.1:sub', '0.0:accent']);
    expect(kindOf({ beat: 0, sub: 0 }, false)).toBe('beat');
  });

  it('wraps when the bar gets shorter mid-bar', () => {
    expect(advance({ beat: 5, sub: 0 }, 4, 1)).toEqual({ beat: 0, sub: 0 });
  });

  it('look-ahead window', () => {
    // 25 ms timer, 100 ms ahead, 120 BPM: at most one tick per window.
    expect(dueTicks(1.0, 0.5, 1.1)).toEqual([1.0]);
    expect(dueTicks(1.0, 0.5, 0.95)).toEqual([]);
    expect(dueTicks(0, 0.05, 0.2).length).toBe(4);
  });

  it('tap tempo', () => {
    expect(tapBpm([0])).toBeNull();
    expect(tapBpm([0, 500, 1000, 1500])).toBe(120);
    expect(tapBpm([0, 600, 5000, 5500])).toBe(120); // the 4.4 s gap starts over
    expect(tapBpm([0, 100])).toBe(260); // clamped
    const many = Array.from({ length: 20 }, (_, i) => (i < 12 ? i * 1000 : 11000 + (i - 11) * 400));
    expect(tapBpm(many)).toBe(150); // only the last 8 taps count
  });
});
