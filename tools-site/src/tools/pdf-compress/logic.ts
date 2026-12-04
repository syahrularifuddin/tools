// Size maths for the PDF compressor.

export interface Saving { saved: number; fraction: number; smaller: boolean; summary: string }

/** Compare sizes in bytes: bytes saved, the fraction of the original saved, and a one-line summary. */
export function saving(before: number, after: number): Saving {
  if (!(before > 0) || !(after >= 0)) return { saved: 0, fraction: 0, smaller: false, summary: 'No size to compare.' };
  const saved = before - after;
  const fraction = saved / before;
  const pct = Math.abs(fraction * 100);
  const p = pct >= 10 ? Math.round(pct) : Math.round(pct * 10) / 10;
  if (saved > 0) return { saved, fraction, smaller: true, summary: `${p}% smaller` };
  if (saved === 0) return { saved, fraction, smaller: false, summary: 'Same size' };
  return { saved, fraction, smaller: false, summary: `${p}% larger` };
}
