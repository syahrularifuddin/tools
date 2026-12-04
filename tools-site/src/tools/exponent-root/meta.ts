import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'exponent-root',
  name: 'Exponent and Root Calculator',
  description: 'Raise a number to any power or take any root, including negative and fractional exponents.',
  category: 'math',
  keywords: ['exponent', 'power', 'root', 'square root', 'cube root', 'nth root', 'x^y'],
  aliases: ['pangkat', 'akar', 'akar kuadrat', 'power calculator'],
  icon: 'superscript',
  related: ['logarithm-calculator', 'scientific-calculator', 'factorial-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<ul>
<li><strong>Power</strong> <code>x^y</code>: a negative exponent means a reciprocal (<code>2^-2 = 1/4</code>) and a fractional one a root (<code>9^0.5 = 3</code>). When both are whole numbers and the result is beyond 2⁵³, it is computed exactly with big integers (up to 20,000 digits) and shown in full.</li>
<li>A negative base only has a real power when the exponent is a fraction with an odd denominator: <code>(−8)^(1/3) = −2</code>, <code>(−8)^(2/3) = 4</code>. Type the exponent as <code>1/3</code> to be exact; decimals are matched to fractions with odd denominators up to 99.</li>
<li><strong>Root</strong> <code>ⁿ√x = x^(1/n)</code>. Odd roots of negative numbers are negative (<code>∛−27 = −3</code>); even roots of negatives are not real. When the root is a whole number it is returned exactly (<code>¹⁰√1024 = 2</code>).</li>
</ul>
<p>Results are rounded to 15 significant digits to remove floating-point noise.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Base: '3', Exponent: '4' }, expect: '3^4 = 81' };
