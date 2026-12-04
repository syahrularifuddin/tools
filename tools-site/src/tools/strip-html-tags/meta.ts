import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'strip-html-tags',
  name: 'Strip HTML Tags',
  description: 'Turn HTML into plain text: tags removed, entities decoded, paragraphs kept.',
  category: 'text',
  keywords: ['html', 'strip tags', 'plain text', 'remove html'],
  aliases: ['html to text', 'hapus tag html'],
  icon: 'code-xml',
  related: ['text-cleaner', 'remove-duplicate-lines', 'sort-lines', 'reverse-lines'],
  engine: 'text-cleaner',
  props: { preset: 'html' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The HTML is read by the browser's own parser into a detached document, so scripts never run and images or styles never load. Scripts, styles and SVG are removed, block elements (paragraphs, headings, list items, table rows) become line breaks, table cells are separated by tabs and entities like <code>&amp;amp;</code> are decoded.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: '<p>Hello <b>world</b> &amp; you</p>' }, expect: 'Hello world & you' };
