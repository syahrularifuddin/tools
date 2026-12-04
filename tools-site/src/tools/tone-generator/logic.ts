// Note names ↔ frequency (12-tone equal temperament, A4 = 440 Hz), a log frequency scale for
// sliders, and the shared volume rule for the audio tools.

export const MIN_HZ = 20;
export const MAX_HZ = 20000;
/** Hard ceiling for any gain we send to the speakers. */
export const MAX_GAIN = 0.5;

/** Volume slider 0–100 % → gain 0–MAX_GAIN (default 40 % = 0.2). */
export function percentToGain(p: number): number {
  return Number.isFinite(p) ? Math.min(100, Math.max(0, p)) / 100 * MAX_GAIN : 0;
}

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export const midiToFreq = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** "A4", "c#3", "Bb2", "F♯5" → Hz, or null. */
export function noteToFreq(name: string): number | null {
  const m = /^\s*([A-Ga-g])\s*([#♯b♭]?)\s*(-?\d{1,2})\s*$/.exec(name);
  if (!m) return null;
  const acc = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0;
  const midi = (Number(m[3]) + 1) * 12 + STEPS[m[1].toUpperCase()] + acc;
  const f = midiToFreq(midi);
  return f >= MIN_HZ && f <= MAX_HZ ? f : null;
}

/** Nearest note and the offset from it in cents. */
export function freqToNote(f: number): { name: string; cents: number; freq: number } {
  const midi = Math.round(69 + 12 * Math.log2(f / 440));
  const cents = Math.round(1200 * Math.log2(f / midiToFreq(midi)));
  return { name: `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`, cents, freq: midiToFreq(midi) };
}

/** Slider position 0–1 → frequency on a log scale from 20 Hz to 20 kHz. */
export const posToFreq = (p: number) => MIN_HZ * (MAX_HZ / MIN_HZ) ** Math.min(1, Math.max(0, p));
export const freqToPos = (f: number) => Math.log(Math.min(MAX_HZ, Math.max(MIN_HZ, f)) / MIN_HZ) / Math.log(MAX_HZ / MIN_HZ);

/** Round a slider frequency to a step that suits its range. */
export function roundFreq(f: number): number {
  const step = f < 100 ? 0.1 : f < 1000 ? 1 : 10;
  return Math.round(Math.round(f / step) * step * 10) / 10;
}
