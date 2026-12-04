import { describe, expect, it } from 'vitest';
import { nextPhase, roundInSet, catchUp, type Phase } from './logic';

describe('pomodoro', () => {
  it('classic cycle with a long break after 4 rounds', () => {
    let s: { phase: Phase; done: number } = { phase: 'focus', done: 0 };
    const seq: string[] = [];
    for (let i = 0; i < 9; i++) { seq.push(`${s.phase}${roundInSet(s.phase, s.done, 4)}`); s = nextPhase(s.phase, s.done, 4); }
    expect(seq).toEqual(['focus1', 'short1', 'focus2', 'short2', 'focus3', 'short3', 'focus4', 'long4', 'focus1']);
    expect(s.done).toBe(5); // the 9th step finished focus round 5
  });

  it('rounds = 1 means a long break every time', () => {
    expect(nextPhase('focus', 0, 1)).toEqual({ phase: 'long', done: 1 });
    expect(nextPhase('focus', 0, 0)).toEqual({ phase: 'long', done: 1 });
  });

  it('catches up after a sleeping tab, from end timestamps', () => {
    const len = (p: Phase) => ({ focus: 25, short: 5, long: 15 })[p] * 60000;
    // Focus ended at t = 25 min; at t = 61 min we are in focus 2 (30–55) → short 2 (55–60) → focus 3 (60–85).
    const r = catchUp('focus', 0, 25 * 60000, 61 * 60000, 4, len);
    expect(r).toEqual({ phase: 'focus', done: 2, endAt: 85 * 60000, transitions: 4 });
    expect(catchUp('focus', 0, 1000, 999, 4, len).transitions).toBe(0);
  });
});
