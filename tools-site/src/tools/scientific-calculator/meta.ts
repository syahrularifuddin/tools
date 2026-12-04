import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'scientific-calculator',
  name: 'Scientific Calculator',
  description: 'Trig, logs, powers, roots, factorials and parentheses, with keyboard input and a history.',
  category: 'math',
  keywords: ['calculator', 'scientific', 'sin', 'cos', 'tan', 'log', 'ln', 'square root', 'power', 'factorial', 'pi'],
  aliases: ['kalkulator', 'kalkulator ilmiah', 'calc'],
  icon: 'calculator',
  featured: true,
  related: ['fraction-calculator', 'percentage-calculator', 'exponent-root', 'logarithm-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your expression is read by a small parser written for this page (nothing is passed to <code>eval</code>). Precedence, from highest: <code>!</code> and <code>%</code>, then <code>^</code> (right to left, so <code>2^3^2 = 512</code>), then unary minus (<code>-2^2 = -4</code>), then <code>× ÷</code>, then <code>+ −</code>, left to right. Writing two things side by side multiplies them: <code>2π</code>, <code>3(4)</code>, <code>2sin(30)</code>. Implicit multiplication has the same precedence as <code>×</code>, so <code>1/2π</code> is <code>(1/2)·π</code>; use parentheses for <code>1/(2π)</code>.</p>
<ul>
<li>Functions: <code>sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh ln log</code> (base 10) <code>log2 sqrt</code> (or <code>√</code>) <code>cbrt abs exp</code>. Parentheses are optional for a single value (<code>√2</code>, <code>sin 30</code>), and unclosed ones are closed at the end.</li>
<li><code>%</code> divides by 100; after <code>+</code> or <code>−</code> it is a percentage of the left side, so <code>50 + 10% = 55</code>.</li>
<li><code>2e3</code> is 2000 (exponent notation); <code>e</code> on its own is Euler's number. <code>Ans</code> is the last result.</li>
<li>In degrees, multiples of 90° are exact (<code>sin(180) = 0</code>, <code>tan(90)</code> is undefined). In degrees the angle is reduced exactly to the nearest multiple of 90° plus a remainder before converting, so huge angles and angles just off 90° stay accurate. In radians, results smaller than 10⁻¹⁵ of the angle are rounding error and shown as 0 (for angles up to 10⁶).</li>
<li>Results are rounded to 15 significant digits to remove floating-point noise (<code>0.1 + 0.2 = 0.3</code>) and shown with 12.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Expression: '(1+2)^3 - 0.1' }, expect: '26.9' };
