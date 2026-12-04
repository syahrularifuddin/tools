import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-chart',
  name: 'CSV Chart Maker',
  description: 'Draw a bar, line, histogram, scatter or pie chart from CSV columns.',
  category: 'data',
  keywords: ['csv', 'chart', 'graph', 'bar', 'line', 'histogram', 'scatter', 'pie', 'plot'],
  aliases: ['grafik csv', 'csv to chart', 'csv plot'],
  icon: 'chart-column',
  related: ['csv-analyzer', 'csv-studio', 'statistics-calculator'],
  engine: 'csv-studio',
  props: { view: 'chart' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>Bar and pie charts group rows by a column and show the sum, average or count of another; at most 24 bars (8 slices) are drawn and the rest are folded into <em>Other</em>. Histograms use equal-width bins (Sturges' rule <code>⌈log2 n + 1⌉</code> unless you set a count). Line charts sort by the x column when it holds numbers or dates. Large tables are thinned evenly to 1,000 line points or 2,000 scatter points.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['sum of score', '177'] };
