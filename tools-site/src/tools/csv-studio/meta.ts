import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-studio',
  name: 'CSV Studio',
  description: 'Open a CSV, TSV or JSON file to clean, reshape, sort, filter, profile, chart and export it.',
  category: 'data',
  keywords: ['csv', 'tsv', 'spreadsheet', 'clean', 'filter', 'sort', 'chart', 'profile', 'excel'],
  aliases: ['csv editor', 'csv viewer', 'olah csv'],
  icon: 'sheet',
  related: ['csv-analyzer', 'csv-cleaner', 'csv-chart', 'csv-to-json', 'csv-to-sql'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>Steps apply in a fixed order: trim, split and merge columns, fill or drop blanks, drop empty rows and columns, remove duplicates, filter, then sort. The preview and every export use the result.</p><p>Numbers are recognised strictly (<code>-12.5</code>, <code>1e3</code>); values with leading zeros such as <code>007</code> stay text so codes are never changed.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { File: 'sample.csv' }, expect: ['5 rows × 4 columns', '1 duplicate found', 'Yogyakarta, DIY'] };
