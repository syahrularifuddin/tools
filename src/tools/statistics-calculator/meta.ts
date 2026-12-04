import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'statistics-calculator',
  name: 'Statistics Calculator',
  description: 'Mean, median, mode, standard deviation, variance, quartiles, percentiles and outliers of a list.',
  category: 'math',
  keywords: ['statistics', 'standard deviation', 'variance', 'quartile', 'percentile', 'iqr', 'outlier', 'median', 'skewness'],
  aliases: ['simpangan baku', 'statistik', 'std dev calculator'],
  icon: 'chart-bell-curve',
  related: ['average-calculator', 'weighted-average', 'percentage-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Paste numbers separated by spaces, commas, semicolons or new lines (in decimal-comma locales, <code>1,5</code> is one number). In a list separated by spaces or new lines, <code>1,000</code> and <code>12,345.6</code> are read as one number each. Anything that is not a number is skipped and listed.</p>
<ul>
<li><strong>Variance</strong> uses Welford's one-pass algorithm, which stays accurate even when values share a large offset. Sample variance divides by <code>n − 1</code>, population variance by <code>n</code>; SD is the square root.</li>
<li><strong>Median, quartiles and percentiles</strong> use linear interpolation between closest ranks, the same as Excel's <code>PERCENTILE.INC</code> / <code>QUARTILE.INC</code>: position <code>h = (n − 1)·p</code>, then interpolate between the values either side.</li>
<li><strong>Outliers</strong> are values below <code>Q1 − 1.5·IQR</code> or above <code>Q3 + 1.5·IQR</code> (Tukey's fences).</li>
<li><strong>Skewness</strong> is the adjusted Fisher–Pearson coefficient (Excel <code>SKEW</code>): <code>n / ((n−1)(n−2)) · Σ((x − mean)/s)³</code>.</li>
<li><strong>Mode</strong> lists every value that occurs most often; if every value occurs once there is no mode.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Data: '2 4 4 4 5 5 7 9' }, expect: '2.13809' };
