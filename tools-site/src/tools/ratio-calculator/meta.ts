import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'ratio-calculator',
  name: 'Ratio Calculator',
  description: 'Simplify a ratio of two or three terms, scale it to a new value, and see it as a fraction or percent.',
  category: 'math',
  keywords: ['ratio', 'simplify ratio', 'scale', 'proportion', 'a:b'],
  aliases: ['perbandingan', 'rasio'],
  icon: 'ratio',
  related: ['proportion-calculator', 'fraction-calculator', 'gcd-lcm', 'percentage-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>Simplify:</strong> decimal terms are first turned into exact fractions and multiplied by the least common multiple of their denominators, so <code>1.5 : 2.25</code> becomes <code>6 : 9</code>. Then every term is divided by their greatest common divisor, giving <code>2 : 3</code>.</p>
<p>The fraction, decimal and percentage compare the first term with the second (<code>A ÷ B</code>). Each term's share is its value divided by the sum of all terms.</p>
<p><strong>Scale:</strong> for <code>A : B = C : D</code>, cross-multiplying gives <code>D = B × C ÷ A</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'First term': '15', 'Second term': '25' }, expect: '3 : 5' };
