// Spacing token scales: a base unit times a list of multipliers, as px and rem, exported as
// CSS variables, JSON or a Tailwind theme block.

export interface Token { name: string; mult: number; px: number; rem: number }

export const PRESETS = {
  linear: { label: 'Linear (1–12)', base: 4, mults: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  tailwind: { label: 'Tailwind-like', base: 4, mults: [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64] },
  '8pt': { label: '8-point grid', base: 8, mults: [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16] },
  doubling: { label: 'Doubling', base: 4, mults: [0.5, 1, 2, 4, 8, 16, 32] },
  fibonacci: { label: 'Fibonacci', base: 4, mults: [1, 2, 3, 5, 8, 13, 21, 34] },
  tshirt: { label: 'T-shirt sizes', base: 16, mults: [0.125, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6] },
} as const;
export type PresetId = keyof typeof PRESETS | 'custom';

const SHIRTS = ['4xs', '3xs', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'];
export const MAX_TOKENS = 40;

const tidy = (n: number) => Number(n.toPrecision(12)) + 0;
const r4 = (n: number) => String(Number(n.toFixed(4)) + 0);

/** "0.5, 1 2" → multipliers, or an error. */
export function parseMults(text: string): number[] | string {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  if (!parts.length) return 'Enter at least one multiplier';
  if (parts.length > MAX_TOKENS) return `Use at most ${MAX_TOKENS} multipliers`;
  const out: number[] = [];
  for (const p of parts) {
    const n = Number(p);
    if (!Number.isFinite(n) || n < 0 || n > 1000) return `"${p}" is not a multiplier from 0 to 1000`;
    out.push(n);
  }
  return [...new Set(out)].sort((a, b) => a - b);
}

/** T-shirt names centred on "md" at multiplier 1 (or the middle when there is no 1). */
function shirtNames(mults: number[]): string[] {
  let mid = mults.indexOf(1);
  if (mid < 0) mid = Math.floor((mults.length - 1) / 2);
  const md = SHIRTS.indexOf('md');
  return mults.map((_, i) => SHIRTS[md + i - mid] ?? `step-${i + 1}`);
}

/** Token names: the multiplier ("0.5" → "0-5"), or t-shirt names. */
export function buildScale(base: number, mults: number[], root: number, names: 'mult' | 'shirt'): Token[] {
  const labels = names === 'shirt' ? shirtNames(mults) : mults.map((m) => String(tidy(m)).replace('.', '-'));
  return mults.map((m, i) => { const px = tidy(base * m); return { name: labels[i], mult: m, px, rem: tidy(px / root) }; });
}

export function validate(base: number, root: number): string | null {
  if (!Number.isFinite(base) || base <= 0) return 'Base unit must be greater than 0';
  if (!Number.isFinite(root) || root <= 0) return 'Root font size must be greater than 0';
  return null;
}

export type Format = 'css' | 'json' | 'tailwind';

export function exportScale(tokens: Token[], format: Format, unit: 'rem' | 'px', prefix = 'space'): string {
  const v = (t: Token) => (unit === 'rem' ? `${r4(t.rem)}rem` : `${r4(t.px)}px`);
  if (format === 'css') return `:root {\n${tokens.map((t) => `  --${prefix}-${t.name}: ${v(t)};${unit === 'rem' ? ` /* ${r4(t.px)}px */` : ''}`).join('\n')}\n}`;
  const obj = Object.fromEntries(tokens.map((t) => [t.name, v(t)]));
  if (format === 'json') return JSON.stringify({ [prefix]: obj }, null, 2);
  const lines = tokens.map((t) => `        '${t.name}': '${v(t)}',`);
  return `// tailwind.config.js\nexport default {\n  theme: {\n    extend: {\n      spacing: {\n${lines.join('\n')}\n      },\n    },\n  },\n};`;
}
