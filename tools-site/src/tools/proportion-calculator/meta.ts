import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'proportion-calculator',
  name: 'Proportion Calculator',
  description: 'Solve a/b = c/d for any one missing value, with the cross-multiplication shown.',
  category: 'math',
  keywords: ['proportion', 'cross multiply', 'rule of three', 'solve for x', 'missing value'],
  aliases: ['aturan tiga', 'perbandingan senilai', 'rule of three calculator'],
  icon: 'scale',
  related: ['ratio-calculator', 'percentage-calculator', 'fraction-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Two ratios are in proportion when <code>A / B = C / D</code>. Multiplying both sides by <code>B × D</code> gives the cross-multiplication rule <code>A × D = B × C</code>, which is solved for whichever value is missing:</p>
<ul><li><code>A = B × C ÷ D</code></li><li><code>B = A × D ÷ C</code></li><li><code>C = A × D ÷ B</code></li><li><code>D = B × C ÷ A</code></li></ul>
<p>With all four values filled in, the tool checks whether the proportion holds. Results are rounded to 15 significant digits to remove floating-point noise.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { A: '3', B: '4', C: '9', D: '' }, expect: '3 / 4 = 9 / 12' };
