import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'html-minifier',
  name: 'HTML Minifier',
  description: 'Shrink HTML by removing comments and safe whitespace, keeping pre, textarea and script untouched.',
  category: 'developer',
  keywords: ['html', 'minify', 'compress', 'whitespace', 'comments', 'markup'],
  aliases: ['html compressor', 'kecilkan html'],
  icon: 'minimize-2',
  engine: 'html-formatter',
  props: { mode: 'minify' },
  related: ['html-formatter', 'css-minifier', 'json-minifier'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Comments are removed (conditional comments are kept), runs of whitespace become one space, and whitespace next to block elements such as <code>div</code>, <code>p</code> and <code>li</code> is dropped because browsers ignore it there. A space between inline elements, as in <code>&lt;b&gt;a&lt;/b&gt; &lt;i&gt;b&lt;/i&gt;</code>, is kept because it shows on the page.</p>
<p><code>pre</code>, <code>textarea</code>, <code>script</code> and <code>title</code> contents are copied exactly; <code>style</code> contents go through the CSS minifier. Attributes and their quotes are left as written, so the page behaves the same.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { HTML: '<ul>\n  <li> Medan </li>\n  <!-- x -->\n  <li>Bogor</li>\n</ul>' }, expect: '<ul><li>Medan</li><li>Bogor</li></ul>' };
