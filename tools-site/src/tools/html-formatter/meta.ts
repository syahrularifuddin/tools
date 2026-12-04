import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'html-formatter',
  name: 'HTML Formatter',
  description: 'Beautify HTML with clean indentation while keeping inline text, pre and script contents intact.',
  category: 'developer',
  keywords: ['html', 'format', 'beautify', 'pretty print', 'indent', 'markup'],
  aliases: ['html beautifier', 'rapikan html', 'html pretty print'],
  icon: 'code-xml',
  related: ['html-minifier', 'css-formatter', 'xml-formatter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The HTML is read by a forgiving tokenizer written for this page (it is never rendered or run). Block elements such as <code>div</code>, <code>ul</code> and <code>section</code> go on their own lines and are indented. Text and inline elements such as <code>strong</code>, <code>a</code> and <code>span</code> stay together on one line, with runs of whitespace shown as one space, which is how browsers display them anyway.</p>
<p><code>pre</code>, <code>textarea</code> and <code>script</code> contents are copied exactly; <code>style</code> contents are tidied with the CSS formatter. Optional end tags (<code>&lt;li&gt;</code>, <code>&lt;p&gt;</code>…) are understood, and tags that are never closed are listed as warnings rather than silently fixed.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { HTML: '<section><h2>Medan</h2><p>Kota <em>besar</em></p></section>' }, expect: ['  <h2>Medan</h2>', '<p>Kota <em>besar</em></p>'] };
