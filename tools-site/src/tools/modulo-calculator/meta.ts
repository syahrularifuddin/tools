import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'modulo-calculator',
  name: 'Modulo Calculator',
  description: 'Remainder of a ÷ n under truncated, floored and Euclidean rules, plus modular exponentiation.',
  category: 'math',
  keywords: ['modulo', 'mod', 'remainder', 'modulus', 'euclidean', 'modular exponentiation', 'powmod'],
  aliases: ['sisa bagi', 'modulus', 'mod calculator'],
  icon: 'repeat',
  related: ['gcd-lcm', 'prime-checker', 'scientific-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every convention writes <code>a = q × n + r</code>; they differ in how the quotient <code>q</code> is rounded, which only matters when a sign is negative:</p>
<ul>
<li><strong>Truncated</strong>: <code>q</code> rounds toward zero, so <code>r</code> takes the sign of <code>a</code>. <code>−7 mod 3 = −1</code>. This is <code>%</code> in JavaScript, C and Java.</li>
<li><strong>Floored</strong>: <code>q</code> rounds down, so <code>r</code> takes the sign of <code>n</code>. <code>−7 mod 3 = 2</code>. This is Python's <code>%</code> and Excel's <code>MOD</code>.</li>
<li><strong>Euclidean</strong>: <code>r</code> is always between 0 and <code>|n| − 1</code>.</li>
</ul>
<p>Whole numbers of any size are exact (big integers). Decimals use floating point and are rounded to 15 significant digits. Modular exponentiation <code>b^e mod m</code> uses square-and-multiply, so huge exponents are fast; the result is in <code>0 … |m| − 1</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Dividend (a)': '-7', 'Divisor (n)': '3' }, expect: '(-7) = (-2) × 3 + (-1)' };
