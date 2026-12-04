import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-analyzer',
  name: 'CSV Analyzer',
  description: 'Profile every column of a CSV: type, blanks, unique values, min, max, mean and most common values.',
  category: 'data',
  keywords: ['csv', 'profile', 'columns', 'statistics', 'summary', 'data quality'],
  aliases: ['analisis csv', 'csv profiler'],
  icon: 'table-properties',
  related: ['csv-studio', 'csv-missing', 'csv-validator'],
  engine: 'csv-studio',
  props: { view: 'profile' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>Each column gets one type: integer, number, true/false, date, date &amp; time or text (mixed columns are text). Sums use compensated addition so long decimal columns don't drift; the mean is the sum divided by filled cells. Unique counts stop at 100,000 distinct values per column.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['Column profile', '34.4', '344'] };
