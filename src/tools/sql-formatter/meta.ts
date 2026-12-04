import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sql-formatter',
  name: 'SQL Formatter',
  description: 'Format SQL queries for PostgreSQL, MySQL, SQL Server, SQLite, BigQuery and more, with keyword case and indent.',
  category: 'developer',
  keywords: ['sql', 'format', 'beautify', 'query', 'postgres', 'mysql', 'tsql', 'pretty print'],
  aliases: ['sql beautifier', 'sql pretty print', 'rapikan sql'],
  icon: 'database',
  related: ['sql-minifier', 'json-formatter', 'css-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The query is formatted by the open-source <code>sql-formatter</code> library, loaded into this page only when you open it. It splits clauses (<code>SELECT</code>, <code>FROM</code>, <code>WHERE</code>…) onto their own lines, indents their contents and can change keyword case. Pick your database's dialect so its own syntax (backticks, <code>$1</code> parameters, <code>TOP</code>, <code>QUALIFY</code>…) is understood.</p>
<p>Formatting only changes whitespace and keyword case; strings, identifiers and comments keep their text. The SQL is never run.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { SQL: 'select kota, count(*) from pelanggan group by kota' }, expect: ['GROUP BY', '  pelanggan'] };
