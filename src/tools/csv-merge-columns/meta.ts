import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-merge-columns',
  name: 'CSV Merge Columns',
  description: 'Join two or more CSV columns into one with a separator, such as first and last name.',
  category: 'data',
  keywords: ['csv', 'merge', 'combine', 'join', 'concatenate', 'columns'],
  aliases: ['gabung kolom csv', 'concatenate csv'],
  icon: 'table-cells-merge',
  related: ['csv-split-column', 'csv-studio', 'csv-cleaner'],
  engine: 'csv-studio',
  props: { view: 'merge' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>The chosen columns are joined in the order you tick them, with the separator between values. Blank cells are skipped so you never get doubled separators. The new column takes the place of the first merged column.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['name_city', 'Ana, Jakarta'] };
