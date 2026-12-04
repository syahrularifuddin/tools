import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'average-calculator',
  name: 'Average Calculator',
  description: 'Mean, median, mode, sum, range and geometric or harmonic mean of a list of numbers.',
  category: 'math',
  keywords: ['average', 'mean', 'median', 'mode', 'sum', 'geometric mean', 'harmonic mean'],
  aliases: ['rata-rata', 'nilai rata rata', 'mean calculator'],
  icon: 'sigma',
  related: ['statistics-calculator', 'weighted-average', 'percentage-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Paste or type numbers separated by spaces, commas, semicolons or new lines (in decimal-comma locales, <code>1,5</code> is one number). Anything that is not a number is skipped and listed.</p>
<ul>
<li><strong>Mean</strong> = sum ÷ count, with a compensated (Neumaier) sum so long lists of decimals stay exact.</li>
<li><strong>Median</strong> is the middle value of the sorted list, or the mean of the two middle values.</li>
<li><strong>Mode</strong> is every value that occurs most often; if all values occur once there is none.</li>
<li><strong>Geometric mean</strong> = <code>(x₁·x₂·…·xₙ)^(1/n)</code>, computed via logarithms; <strong>harmonic mean</strong> = <code>n ÷ Σ(1/x)</code>. Both need every value above zero.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Numbers: '10 20 30 45' }, expect: '26.25' };
