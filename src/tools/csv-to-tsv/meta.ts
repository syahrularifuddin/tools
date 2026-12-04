import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-to-tsv',
  name: 'CSV to TSV',
  description: 'Convert a comma-separated CSV to tab-separated values for spreadsheets and databases.',
  category: 'data',
  keywords: ['csv', 'tsv', 'tab', 'convert'],
  aliases: ['comma to tab', 'csv converter'],
  icon: 'arrow-right-left',
  related: ['tsv-to-csv', 'csv-delimiter-converter', 'csv-formatter'],
  engine: 'csv-studio',
  props: { view: 'convert', to: 'tsv' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>Fields are joined with tabs. A field is quoted only if it contains a tab, a quote or a line break, so commas inside values come through unchanged.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['TSV · 6 lines'] };
