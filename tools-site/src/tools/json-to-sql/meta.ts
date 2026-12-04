import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'json-to-sql',
  name: 'JSON to SQL',
  description: 'Turn a JSON array into CREATE TABLE and INSERT statements for PostgreSQL, MySQL, SQLite or SQL Server.',
  category: 'developer',
  keywords: ['json', 'sql', 'insert', 'create table', 'postgres', 'mysql', 'sqlite', 'import'],
  aliases: ['json ke sql', 'json2sql'],
  icon: 'database-zap',
  related: ['csv-to-sql', 'sql-insert-generator', 'json-to-csv'],
  engine: 'csv-studio',
  props: { view: 'convert', source: 'json', to: 'sql' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The rows come from the top-level array, or from the first array of objects inside the document. Nested objects become dotted columns (<code>address.city</code>) and arrays are stored as JSON text.</p><p>Types are inferred from the values: whole numbers <code>INTEGER</code>, decimals <code>DECIMAL(p, s)</code>, true/false <code>BOOLEAN</code>, ISO dates <code>DATE</code>, other text <code>VARCHAR</code>. <code>null</code> becomes <code>NULL</code>. Names are quoted for the chosen dialect and quotes in strings are doubled.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { "JSON file": 'sample.json' }, expect: ['INSERT INTO "sample"', '(1, 9.5)'] };
