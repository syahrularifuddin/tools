import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-formatter',
  name: 'CSV Formatter',
  description: 'Rewrite a CSV with consistent quoting, delimiter and line endings, and trimmed values.',
  category: 'data',
  keywords: ['csv', 'format', 'normalize', 'quote', 'line endings', 'crlf'],
  aliases: ['rapikan csv', 'csv beautifier', 'csv normalizer'],
  icon: 'align-left',
  related: ['csv-validator', 'csv-delimiter-converter', 'csv-studio'],
  engine: 'csv-studio',
  props: { view: 'convert', to: 'csv' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>The output follows RFC 4180: fields are quoted only when they contain the delimiter, a quote, a line break or leading/trailing spaces (or always, if you choose), and quotes inside are doubled. Choose LF or CRLF line endings and a BOM for Excel.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['CSV · 6 lines', 'Dewi,"Yogyakarta, DIY",38,75'] };
