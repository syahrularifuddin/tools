import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sql-in-clause',
  name: 'SQL IN Clause Generator',
  description: 'Turn a pasted list of IDs or values into a quoted SQL IN (...) list, without duplicates.',
  category: 'developer',
  keywords: ['sql', 'in', 'where in', 'list', 'ids', 'query', 'quote values'],
  aliases: ['sql in list', 'where in generator', 'daftar id sql'],
  icon: 'brackets',
  related: ['sql-insert-generator', 'csv-to-sql', 'json-to-sql'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Paste a column from a spreadsheet (one value per line) or a single comma-separated line. Values are trimmed, blank lines are skipped and one pair of surrounding quotes is removed.</p>
<ul>
<li><strong>Auto quoting</strong> leaves the list bare when every value is a plain number (<code>42</code>, <code>-1.5</code>) and otherwise quotes every value as a string, doubling any <code>'</code> inside (for MySQL, backslashes are doubled too). SQL Server gets <code>N'…'</code> for non-ASCII text. Values with leading zeros such as <code>007</code> are treated as text.</li>
<li><strong>Duplicates</strong> are removed keeping the first occurrence, so the order of your list is preserved.</li>
<li><strong>Long lists</strong>: some databases cap the number of items in one IN list (Oracle allows 1,000). Set a maximum and the list is split into <code>(col IN (…) OR col IN (…))</code>; for NOT IN the parts are joined with AND.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Values: '1\n2\n2\n3', 'Column name': 'id' }, expect: 'WHERE id IN (1, 2, 3)' };
