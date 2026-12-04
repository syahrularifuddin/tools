import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-duplicates',
  name: 'CSV Duplicate Finder',
  description: 'Find repeated rows in a CSV, by whole row or by one column, and remove them.',
  category: 'data',
  keywords: ['csv', 'duplicates', 'dedupe', 'unique', 'repeated rows'],
  aliases: ['hapus duplikat csv', 'remove duplicates csv'],
  icon: 'copy-x',
  related: ['csv-cleaner', 'csv-missing', 'csv-studio'],
  engine: 'csv-studio',
  props: { view: 'duplicates' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>Rows are compared cell by cell (exact match, optionally after trimming spaces), or by the value of a single key column. Removing duplicates keeps the first row of each group and drops the later ones.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['Duplicate rows', '1, 4'] };
