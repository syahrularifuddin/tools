// Metronome maths: tick spacing, bar position, tap tempo and the look-ahead window.

export const MIN_BPM = 30;
export const MAX_BPM = 260;

export const clampBpm = (b: number) => Math.min(MAX_BPM, Math.max(MIN_BPM, Number.isFinite(b) ? b : 120));

/** Seconds between ticks (beats split into `subdivision` parts). */
export const tickSeconds = (bpm: number, subdivision = 1) => 60 / clampBpm(bpm) / Math.max(1, subdivision);

export interface Pos { beat: number; sub: number }

/** Next tick position; reads the current settings so changes apply from the next tick. */
export function advance(p: Pos, beatsPerBar: number, subdivision: number): Pos {
  const sub = p.sub + 1;
  if (sub < subdivision) return { beat: p.beat, sub };
  const beat = p.beat + 1;
  return { beat: beat < beatsPerBar ? beat : 0, sub: 0 };
}

export type Kind = 'accent' | 'beat' | 'sub';
export const kindOf = (p: Pos, accent: boolean): Kind => (p.sub ? 'sub' : p.beat === 0 && accent ? 'accent' : 'beat');

/** Tick times that fall before `horizon`, starting at `next`, `step` apart. */
export function dueTicks(next: number, step: number, horizon: number): number[] {
  const out: number[] = [];
  for (let t = next; t < horizon; t += step) out.push(t);
  return out;
}

/**
 * Tap tempo from tap timestamps in ms (oldest first). Uses the last 8 taps; a pause longer
 * than 2 s starts over. Returns null until there are two taps.
 */
export function tapBpm(taps: number[]): number | null {
  let start = taps.length - 1;
  while (start > 0 && taps[start] - taps[start - 1] <= 2000 && taps.length - start < 8) start--;
  const recent = taps.slice(start);
  if (recent.length < 2) return null;
  const avg = (recent[recent.length - 1] - recent[0]) / (recent.length - 1);
  return Math.round(clampBpm(60000 / avg));
}
