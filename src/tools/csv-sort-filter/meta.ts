import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-sort-filter',
  name: 'CSV Sort & Filter',
  description: 'Sort CSV rows by any column and keep only the rows that match a condition.',
  category: 'data',
  keywords: ['csv', 'sort', 'filter', 'order', 'search', 'rows'],
  aliases: ['urutkan csv', 'filter csv'],
  icon: 'list-filter',
  related: ['csv-studio', 'csv-cleaner', 'csv-analyzer'],
  engine: 'csv-studio',
  props: { view: 'sortfilter' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>Columns that hold only numbers sort numerically; other columns use natural order, so <code>file2</code> comes before <code>file10</code>, ignoring case. Blank cells always go last. Text conditions ignore case; greater/less than compare numbers when both sides are numbers. Sorting is stable: equal rows keep their order.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, fill: { "Filter column": 'city', "Filter value": 'Jakarta' }, expect: ['3 filtered out of 5', '2 rows × 4 columns'] };
