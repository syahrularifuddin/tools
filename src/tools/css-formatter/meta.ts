import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'css-formatter',
  name: 'CSS Formatter',
  description: 'Beautify CSS: one declaration per line, indented @media and nested rules, one selector per line.',
  category: 'developer',
  keywords: ['css', 'format', 'beautify', 'pretty print', 'indent', 'stylesheet'],
  aliases: ['css beautifier', 'rapikan css', 'unminify css'],
  icon: 'paintbrush',
  related: ['css-minifier', 'html-formatter', 'sql-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The stylesheet is split into tokens (strings, <code>url(…)</code>, comments, braces, semicolons and the rest), then into blocks and statements. Each block opens on its selector line, declarations go one per line as <code>name: value;</code>, nested <code>@media</code>, <code>@supports</code> and nested rules are indented, and comma-separated selectors get a line each.</p>
<p>Text inside strings and <code>url(…)</code> is never changed. Unbalanced braces, unclosed strings and unclosed comments are reported with their line and column instead of being guessed at.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { CSS: '.kartu{warna:biru;margin:0}' }, expect: ['.kartu {', '  margin: 0;'] };
