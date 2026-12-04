// Pomodoro cycle: focus → short break → … → after N focus rounds, a long break.

export type Phase = 'focus' | 'short' | 'long';

export const phaseName: Record<Phase, string> = { focus: 'Focus', short: 'Short break', long: 'Long break' };

/** `done` = focus rounds completed so far. Returns the next phase and the updated count. */
export function nextPhase(phase: Phase, done: number, roundsBeforeLong: number): { phase: Phase; done: number } {
  if (phase !== 'focus') return { phase: 'focus', done };
  const d = done + 1;
  return { phase: d % Math.max(1, roundsBeforeLong) === 0 ? 'long' : 'short', done: d };
}

/** 1-based round within the current set, for "Round 2 of 4". */
export const roundInSet = (phase: Phase, done: number, rounds: number) => {
  const r = Math.max(1, rounds);
  return phase === 'focus' ? (done % r) + 1 : ((done - 1) % r) + 1;
};

/**
 * With auto-start on, phases chain back to back from the previous end timestamp, so a tab that
 * was asleep catches up exactly. Returns the phase running at `now` and when it ends.
 */
export function catchUp(
  phase: Phase, done: number, endAt: number, now: number, rounds: number, lengthMs: (p: Phase) => number,
): { phase: Phase; done: number; endAt: number; transitions: number } {
  let p = phase, d = done, e = endAt, n = 0;
  while (now >= e && n < 1000) {
    ({ phase: p, done: d } = nextPhase(p, d, rounds));
    e += lengthMs(p);
    n++;
  }
  return { phase: p, done: d, endAt: e, transitions: n };
}
