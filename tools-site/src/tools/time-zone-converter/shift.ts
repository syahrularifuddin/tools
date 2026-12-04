// Own module so tools that only need the label (world clock, time calculator) skip the converter's logic chunk.
export const shiftLabel = (n: number): string => (n === 0 ? '' : n === 1 ? '+1 day' : n === -1 ? '−1 day' : `${n > 0 ? '+' : '−'}${Math.abs(n)} days`);
