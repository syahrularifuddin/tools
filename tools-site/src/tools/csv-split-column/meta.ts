import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-split-column',
  name: 'CSV Split Column',
  description: 'Split one CSV column into several on a separator, such as "City, Province" into two columns.',
  category: 'data',
  keywords: ['csv', 'split', 'column', 'separate', 'text to columns'],
  aliases: ['pisah kolom csv', 'text to columns'],
  icon: 'table-cells-split',
  related: ['csv-merge-columns', 'csv-studio', 'csv-cleaner'],
  engine: 'csv-studio',
  props: { view: 'split' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>Each cell is split on the separator text and the parts are trimmed. The number of new columns is the most parts found in any row; rows with fewer parts get blanks. New columns are named after the original with <code>_1</code>, <code>_2</code>…</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['city_2', 'DIY'] };
