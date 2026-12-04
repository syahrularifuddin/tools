import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-missing',
  name: 'CSV Missing Values',
  description: 'Count blank cells per column in a CSV, then fill them or drop incomplete rows.',
  category: 'data',
  keywords: ['csv', 'missing', 'blank', 'empty', 'null', 'na', 'fill'],
  aliases: ['nilai kosong csv', 'csv blanks'],
  icon: 'grid-2x2-x',
  related: ['csv-cleaner', 'csv-analyzer', 'csv-duplicates'],
  engine: 'csv-studio',
  props: { view: 'missing' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>A cell is blank when it is empty or holds only spaces. The share is blank cells divided by the number of rows. Filling replaces every blank with the value you type; dropping removes each row with at least one blank.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['Blanks per column', '20%'] };
