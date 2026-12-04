import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'standard-deviation',
  name: 'Standard Deviation Calculator',
  description: 'Sample and population standard deviation and variance of a list, with the steps shown.',
  category: 'math',
  keywords: ['standard deviation', 'sd', 'stdev', 'variance', 'sigma', 'spread'],
  aliases: ['simpangan baku', 'standar deviasi', 'stdev calculator'],
  icon: 'sigma',
  related: ['statistics-calculator', 'percentile-calculator', 'average-calculator'],
  engine: 'statistics-calculator',
  props: { focus: 'sd' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Paste numbers separated by spaces, commas or new lines. The mean is <code>x̄ = Σx / n</code> and the sum of squared deviations <code>Σ(x − x̄)²</code> is computed with Welford's one-pass algorithm, which stays accurate when values share a large offset.</p>
<ul>
<li><strong>Sample</strong> (your data is a sample of a larger group): <code>s = √(Σ(x − x̄)² / (n − 1))</code>, like Excel <code>STDEV.S</code>.</li>
<li><strong>Population</strong> (your data is the whole group): <code>σ = √(Σ(x − x̄)² / n)</code>, like Excel <code>STDEV.P</code>.</li>
</ul>
<p>Variance is the square of the standard deviation.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Data: '2 4 4 4 5 5 7 9' }, expect: ['2.13809', 'Population σ = 2', '= 32'] };
