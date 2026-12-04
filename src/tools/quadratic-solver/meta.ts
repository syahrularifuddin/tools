import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'quadratic-solver',
  name: 'Quadratic Equation Solver',
  description: 'Solve ax² + bx + c = 0: real or complex roots, exact surd form, discriminant, vertex and a graph.',
  category: 'math',
  keywords: ['quadratic', 'equation', 'roots', 'discriminant', 'vertex', 'parabola', 'quadratic formula', 'complex roots'],
  aliases: ['persamaan kuadrat', 'rumus abc', 'quadratic formula'],
  icon: 'square-function',
  related: ['scientific-calculator', 'exponent-root', 'fraction-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The quadratic formula gives <code>x = (−b ± √D) / 2a</code> with the discriminant <code>D = b² − 4ac</code>. If <code>D &gt; 0</code> there are two real roots, if <code>D = 0</code> one double root, and if <code>D &lt; 0</code> two complex roots <code>−b/2a ± (√−D / 2a)i</code>.</p>
<p>To avoid losing precision when one root is tiny, the roots are computed as <code>q = −(b + sign(b)·√D) / 2</code>, <code>x₁ = q/a</code>, <code>x₂ = c/q</code>. The exact form scales the coefficients to whole numbers, pulls square factors out of the root (<code>√72 = 6√2</code>) and reduces the fraction. The vertex is <code>(−b/2a, c − b²/4a)</code>.</p>
<p>When <code>a = 0</code> the equation is linear and <code>x = −c/b</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { a: '1', b: '2', c: '5' }, expect: '−1 ± 2i' };
