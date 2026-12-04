import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'csv-to-sql',
  name: 'CSV to SQL',
  description: 'Turn a CSV into CREATE TABLE and INSERT statements for PostgreSQL, MySQL, SQLite or SQL Server.',
  category: 'developer',
  keywords: ['csv', 'sql', 'insert', 'create table', 'postgres', 'mysql', 'sqlite', 'sql server', 'import'],
  aliases: ['csv ke sql', 'csv2sql'],
  icon: 'database',
  related: ['json-to-sql', 'sql-insert-generator', 'sql-in-clause'],
  engine: 'csv-studio',
  props: { view: 'convert', to: 'sql' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Parsing follows RFC 4180: fields in double quotes may contain the delimiter, line breaks and doubled quotes (<code>""</code>). The delimiter (comma, semicolon, tab or pipe) is detected from the first lines; a byte-order mark and Windows line endings are handled. Files are read in this tab only; large files are parsed in a background worker.</p><p>Column types are inferred from every value: whole numbers become <code>INTEGER</code> (<code>BIGINT</code> beyond 2,147,483,647), decimals <code>DECIMAL(p, s)</code> sized to fit, ISO dates <code>DATE</code>/<code>TIMESTAMP</code>, true/false <code>BOOLEAN</code> (<code>BIT</code> in SQL Server), anything else <code>VARCHAR</code> rounded up to 50 characters (or <code>TEXT</code>). Columns without blanks get <code>NOT NULL</code>.</p><p>Names are always quoted for the dialect and strings escape <code>'</code> as <code>''</code> (and backslashes in MySQL). SQL Server batches are capped at 1,000 rows per INSERT.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "CSV file": 'sample.csv' }, expect: ['CREATE TABLE "sample"', 'DECIMAL(3, 1)', '\'Yogyakarta, DIY\''] };
