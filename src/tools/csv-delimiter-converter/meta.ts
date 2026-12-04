import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-delimiter-converter',
  name: 'CSV Delimiter Converter',
  description: 'Change a CSV delimiter between comma, semicolon, tab and pipe.',
  category: 'data',
  keywords: ['csv', 'delimiter', 'separator', 'semicolon', 'comma', 'pipe', 'tab'],
  aliases: ['ubah pemisah csv', 'semicolon csv', 'excel csv'],
  icon: 'arrow-right-left',
  related: ['csv-to-tsv', 'tsv-to-csv', 'csv-formatter'],
  engine: 'csv-studio',
  props: { view: 'convert', to: 'delim', outDelim: ';' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>The input delimiter is detected (or chosen), every field is read with its quoting rules, and the table is written again with the new delimiter. Semicolons suit spreadsheet apps in locales that use a decimal comma, such as Indonesia and most of Europe.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['name;city;age;score'] };
