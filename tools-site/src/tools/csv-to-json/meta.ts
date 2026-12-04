import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-to-json',
  name: 'CSV to JSON',
  description: 'Convert CSV rows to a JSON array of objects or arrays, with numbers and booleans typed.',
  category: 'data',
  keywords: ['csv', 'json', 'convert', 'array', 'objects'],
  aliases: ['konversi csv ke json', 'csv2json'],
  icon: 'braces',
  related: ['json-to-csv', 'csv-to-sql', 'csv-studio'],
  engine: 'csv-studio',
  props: { view: 'convert', to: 'json' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>The header row gives the keys. With typing on, a column whose filled cells are all numbers becomes JSON numbers and a column of true/false or yes/no becomes booleans; blank cells become <code>null</code>. Values with leading zeros stay strings.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['"name": "Ana"', '"age": 31'] };
