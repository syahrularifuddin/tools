import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'factorial-calculator',
  name: 'Factorial Calculator',
  description: 'Exact n! and n!! up to 10,000, with digit count, trailing zeros and scientific notation.',
  category: 'math',
  keywords: ['factorial', 'n!', 'double factorial', 'permutations', 'trailing zeros', 'big number'],
  aliases: ['faktorial', 'factorial'],
  icon: 'asterisk',
  related: ['prime-checker', 'exponent-root', 'scientific-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>n! = 1 × 2 × … × n</code>, with <code>0! = 1</code>. The product is exact: it uses big integers and multiplies by binary splitting (the range is halved recursively so the two numbers in each multiplication are about the same size, which is much faster than multiplying one by one). The double factorial <code>n!!</code> multiplies every second number: <code>9!! = 9 × 7 × 5 × 3 × 1</code>.</p>
<p>Trailing zeros come from factors of 10 = 2 × 5; for <code>n!</code> there are <code>⌊n/5⌋ + ⌊n/25⌋ + ⌊n/125⌋ + …</code> of them (Legendre's formula). The scientific form is taken from the leading digits of the exact result.</p>
<p>Large values are computed in a background thread so the page stays responsive.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { n: '25' }, expect: '15511210043330985984000000' };
