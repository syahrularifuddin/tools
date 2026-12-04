import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sql-insert-generator',
  name: 'SQL INSERT Generator',
  description: 'Paste rows from a spreadsheet or CSV and get batched INSERT statements for your database.',
  category: 'developer',
  keywords: ['sql', 'insert', 'statement', 'generator', 'rows', 'spreadsheet', 'bulk insert'],
  aliases: ['buat insert sql', 'insert into generator'],
  icon: 'list-plus',
  related: ['csv-to-sql', 'json-to-sql', 'sql-in-clause'],
  engine: 'csv-studio',
  props: { view: 'convert', to: 'sql', create: false },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Copy cells from Excel, Google Sheets or Numbers (they paste as tab-separated text) or paste CSV; the delimiter is detected. The first row names the columns.</p><p>Numbers are written bare, true/false as the dialect's boolean, blanks as <code>NULL</code>, and text in single quotes with <code>'</code> doubled. Rows are grouped into multi-row INSERTs (set 1 for one statement per row).</p>
`;

export const e2e: ToolExtras['e2e'] = { fill: { "Table name": 'customers' }, expect: ['INSERT INTO "customers"', '\'Ana Putri\''] };
