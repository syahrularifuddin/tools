import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'html-entities',
  name: 'HTML Entity Encoder',
  description: 'Escape text for HTML: & < > " and \' become entities, optionally every non-ASCII character too.',
  category: 'developer',
  keywords: ['html', 'entities', 'escape', 'encode', 'amp', 'lt', 'gt'],
  aliases: ['html escape', 'html encode'],
  icon: 'ampersand',
  engine: 'encoder',
  props: { codec: 'html' },
  related: ['html-decode', 'url-encoder', 'json-escape'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The five characters with a meaning in HTML are replaced: <code>&amp;</code> → <code>&amp;amp;</code>, <code>&lt;</code> → <code>&amp;lt;</code>, <code>&gt;</code> → <code>&amp;gt;</code>, <code>"</code> → <code>&amp;quot;</code>, <code>'</code> → <code>&amp;#39;</code>. That is enough for text inside elements and quoted attributes.</p>
<p>With the option on, every character above ASCII becomes a hexadecimal reference by code point, so an emoji is one entity such as <code>&amp;#x1F44B;</code>.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: '<b>Tom & Jerry</b>' }, expect: '&lt;b&gt;Tom &amp; Jerry&lt;/b&gt;' };
