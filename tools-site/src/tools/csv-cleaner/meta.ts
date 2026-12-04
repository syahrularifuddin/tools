import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-cleaner',
  name: 'CSV Cleaner',
  description: 'Trim spaces, remove empty rows, empty columns and duplicates, and fill blank cells in a CSV.',
  category: 'data',
  keywords: ['csv', 'clean', 'trim', 'duplicates', 'empty rows', 'blank'],
  aliases: ['bersihkan csv', 'csv cleanup'],
  icon: 'wand-sparkles',
  related: ['csv-duplicates', 'csv-missing', 'csv-studio'],
  engine: 'csv-studio',
  props: { view: 'clean' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>Cleaning runs in this order: trim spaces, fill or remove blanks, remove fully empty rows, remove empty columns, then remove duplicate rows (the first copy is kept). Two rows are duplicates when every cell matches exactly after trimming.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['1 duplicate removed', '4 rows × 4 columns'] };
