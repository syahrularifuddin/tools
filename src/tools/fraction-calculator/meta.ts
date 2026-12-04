import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'fraction-calculator',
  name: 'Fraction Calculator',
  description: 'Add, subtract, multiply and divide fractions and mixed numbers exactly; convert decimals to fractions.',
  category: 'math',
  keywords: ['fraction', 'mixed number', 'simplify', 'numerator', 'denominator', 'decimal to fraction', 'repeating decimal'],
  aliases: ['pecahan', 'kalkulator pecahan', 'decimal to fraction'],
  icon: 'divide',
  related: ['ratio-calculator', 'gcd-lcm', 'percentage-calculator', 'scientific-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Fractions are stored as exact pairs of big integers, so there is no rounding at any step. Mixed numbers like <code>1 2/3</code> become <code>5/3</code>, and decimals like <code>0.75</code> become <code>75/100</code>. Each result is reduced by dividing the numerator and denominator by their greatest common divisor (Euclid's algorithm).</p>
<ul>
<li><code>a/b + c/d = (ad + cb) / bd</code>, <code>a/b × c/d = ac / bd</code>, <code>a/b ÷ c/d = ad / bc</code>.</li>
<li>The decimal comes from long division. When a remainder repeats, the digits between the two occurrences repeat forever and are shown in parentheses: <code>1/6 = 0.1(6)</code>, <code>1/7 = 0.(142857)</code>. Expansions are cut at 100 decimal places.</li>
<li>Decimal to fraction accepts the same notation: <code>0.1(6)</code> means 0.1666…, which is <code>(16 − 1) / 90 = 1/6</code>.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'First fraction': '1/2', 'Second fraction': '1/3' }, expect: ['5/6', '0.8(3)'] };
