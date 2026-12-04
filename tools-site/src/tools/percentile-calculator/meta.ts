import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'percentile-calculator',
  name: 'Percentile Calculator',
  description: 'Find any percentile of a list (P90, quartiles, median) and the percentile rank of a value.',
  category: 'math',
  keywords: ['percentile', 'quartile', 'median', 'percentile rank', 'p90', 'p95', 'p99'],
  aliases: ['persentil', 'kuartil', 'percentile rank calculator'],
  icon: 'percent',
  related: ['statistics-calculator', 'standard-deviation', 'average-calculator'],
  engine: 'statistics-calculator',
  props: { focus: 'percentile' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Values are sorted, then the p-th percentile is found by linear interpolation between closest ranks, the same as Excel <code>PERCENTILE.INC</code>: position <code>h = (n − 1) · p / 100</code> (counting from 0), and the result is <code>x[⌊h⌋] + (h − ⌊h⌋) · (x[⌊h⌋+1] − x[⌊h⌋])</code>. P50 is the median; P25 and P75 are the quartiles.</p>
<p>The <strong>percentile rank</strong> of a value is the share of values below it, counting values equal to it as half: <code>(below + equal / 2) / n × 100</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Data: '1 2 3 4 5 6 7 8 9 10', Percentile: '90', 'Value to rank': '5' }, expect: ['9.1', '45%'] };
