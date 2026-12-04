import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'tsv-to-csv',
  name: 'TSV to CSV',
  description: 'Convert tab-separated values to comma-separated CSV, quoting fields that need it.',
  category: 'data',
  keywords: ['tsv', 'csv', 'tab', 'convert'],
  aliases: ['tab to comma', 'tsv converter'],
  icon: 'arrow-right-left',
  related: ['csv-to-tsv', 'csv-delimiter-converter', 'csv-formatter'],
  engine: 'csv-studio',
  props: { view: 'convert', delimiter: 'tab', to: 'csv' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>Each tab-separated field becomes a CSV field; fields with commas, quotes or line breaks are wrapped in double quotes with inner quotes doubled.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "TSV file": 'sample.tsv' }, expect: ['CSV · 3 lines', 'name,city,age'] };
