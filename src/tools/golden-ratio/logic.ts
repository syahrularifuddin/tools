// Golden-ratio splits and modular type scales.

export const PHI = (1 + Math.sqrt(5)) / 2;

/** Split a length into a + b with a / b = φ (a is the longer part). */
export function split(length: number): { a: number; b: number } {
  const a = length / PHI;
  return { a, b: length - a };
}

/** Extend a length by φ: the length becomes the shorter part of length × φ. */
export function extend(length: number): { total: number; added: number; shorter: number } {
  const total = length * PHI;
  return { total, added: total - length, shorter: length / PHI };
}

export const RATIOS = [
  { id: 'minor-second', name: 'Minor second', value: 16 / 15 },
  { id: 'major-second', name: 'Major second', value: 9 / 8 },
  { id: 'minor-third', name: 'Minor third', value: 6 / 5 },
  { id: 'major-third', name: 'Major third', value: 5 / 4 },
  { id: 'perfect-fourth', name: 'Perfect fourth', value: 4 / 3 },
  { id: 'augmented-fourth', name: 'Augmented fourth', value: Math.SQRT2 },
  { id: 'perfect-fifth', name: 'Perfect fifth', value: 3 / 2 },
  { id: 'golden', name: 'Golden ratio', value: PHI },
];

export interface Step { step: number; px: number; rem: number }

/** base × ratio^step for step = −down … up, largest first. rem assumes `root` px. */
export function typeScale(base: number, ratio: number, up: number, down: number, root = 16): Step[] {
  const out: Step[] = [];
  for (let i = up; i >= -down; i--) {
    const px = base * ratio ** i;
    out.push({ step: i, px, rem: px / root });
  }
  return out;
}

const r4 = (n: number) => String(Number(n.toFixed(4)));

export function scaleCss(steps: Step[]): string {
  const name = (i: number) => (i < 0 ? `--step--${-i}` : `--step-${i}`);
  return `:root {\n${steps.map((s) => `  ${name(s.step)}: ${r4(s.rem)}rem; /* ${r4(s.px)}px */`).join('\n')}\n}`;
}

export function validateScale(base: number, ratio: number, up: number, down: number): string | null {
  if (!Number.isFinite(base) || base <= 0) return 'Base size must be greater than 0';
  if (!Number.isFinite(ratio) || ratio <= 1) return 'Ratio must be greater than 1';
  if (![up, down].every((n) => Number.isInteger(n) && n >= 0 && n <= 12)) return 'Steps must be whole numbers from 0 to 12';
  return null;
}
