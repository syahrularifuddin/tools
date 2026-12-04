import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'logarithm-calculator',
  name: 'Logarithm Calculator',
  description: 'Log of a number in any base, plus ln, log10 and log2, and the antilog.',
  category: 'math',
  keywords: ['logarithm', 'log', 'ln', 'natural log', 'log10', 'log2', 'antilog', 'base'],
  aliases: ['logaritma', 'log calculator'],
  icon: 'chart-line',
  related: ['exponent-root', 'scientific-calculator', 'quadratic-solver'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The logarithm answers "to what power must <code>b</code> be raised to get <code>x</code>?": <code>log_b(x) = y</code> exactly when <code>b^y = x</code>. Any base is handled with the change-of-base rule <code>log_b(x) = ln(x) ÷ ln(b)</code>; bases 10, 2 and e use the direct functions. When the answer is a whole number <code>k</code> and <code>b^k</code> equals <code>x</code> exactly, it is shown exactly (<code>log₃ 243 = 5</code>).</p>
<p>The logarithm needs <code>x &gt; 0</code>, and the base must be positive and not 1. The antilog is the inverse: <code>b^y</code>. Type <code>e</code> as the base for natural logs. Results are rounded to 15 significant digits.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Number: '1024', Base: '2' }, expect: '2^10 = 1,024' };
