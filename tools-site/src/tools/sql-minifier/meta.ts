import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sql-minifier',
  name: 'SQL Minifier',
  description: 'Put SQL on one line: strip comments and extra whitespace without touching strings or identifiers.',
  category: 'developer',
  keywords: ['sql', 'minify', 'compress', 'one line', 'whitespace', 'comments'],
  aliases: ['sql compressor', 'sql one line'],
  icon: 'database',
  engine: 'sql-formatter',
  props: { mode: 'minify' },
  related: ['sql-formatter', 'json-minifier'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The SQL is split into tokens: whitespace, comments, quoted text (<code>'…'</code>, <code>"…"</code>, <code>\`…\`</code>, PostgreSQL <code>$tag$…$tag$</code>) and everything else. Comments are dropped, whitespace runs become one space, and spaces next to brackets, commas and semicolons are removed. Quoted text is copied exactly.</p>
<p>Spaces between operators are kept on purpose: removing the space in <code>1 - -1</code> would create <code>--</code>, which starts a comment. MySQL <code>/*! … */</code> and optimizer hints <code>/*+ … */</code> are kept because they change how the query runs.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { SQL: "select  kota ,\n  nama -- komentar\nfrom pelanggan where kota = 'Medan  Kota'" }, expect: "select kota,nama from pelanggan where kota = 'Medan  Kota'" };
