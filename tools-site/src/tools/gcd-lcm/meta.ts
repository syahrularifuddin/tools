import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'gcd-lcm',
  name: 'GCD and LCM Calculator',
  description: 'Greatest common divisor and least common multiple of two or more whole numbers, with Euclid steps.',
  category: 'math',
  keywords: ['gcd', 'lcm', 'hcf', 'gcf', 'greatest common divisor', 'least common multiple', 'euclid'],
  aliases: ['fpb', 'kpk', 'fpb kpk'],
  icon: 'git-compare',
  related: ['prime-checker', 'fraction-calculator', 'ratio-calculator', 'modulo-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The GCD uses Euclid's algorithm: replace the pair <code>(a, b)</code> with <code>(b, a mod b)</code> until the remainder is 0; the last non-zero remainder is the GCD. For more than two numbers it is applied in turn: <code>gcd(a, b, c) = gcd(gcd(a, b), c)</code>.</p>
<p>The LCM comes from the GCD: <code>lcm(a, b) = |a × b| ÷ gcd(a, b)</code>, again applied in turn. Signs are ignored, and the LCM of anything with 0 is 0.</p>
<p>All arithmetic uses exact big integers, so numbers with up to 200 digits work.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Numbers: '84, 126' }, expect: ['42', '252'] };
