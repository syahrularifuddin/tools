import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'markdown-link-extractor',
  name: 'Markdown Link Extractor',
  description: 'List every link and image URL in a Markdown file, with line numbers. Copy them or export CSV.',
  category: 'text',
  keywords: ['markdown', 'links', 'urls', 'extract', 'images', 'references', 'broken links', 'csv'],
  aliases: ['md link extractor', 'extract links from markdown'],
  icon: 'link-2',
  related: ['markdown-toc', 'markdown-formatter', 'markdown-editor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each line is scanned for inline links <code>[text](url)</code> and images <code>![alt](src)</code> (optional titles and URLs with balanced parentheses are handled), reference links <code>[text][id]</code> resolved against their definitions <code>[id]: url</code>, autolinks <code>&lt;https://…&gt;</code> and <code>&lt;name@example.com&gt;</code>, HTML <code>&lt;a href&gt;</code> and <code>&lt;img src&gt;</code>, and bare <code>https://</code> or <code>www.</code> addresses.</p>
<p>Fenced code blocks and inline <code>code</code> are skipped. Bare URLs lose trailing punctuation and unmatched closing brackets, as GitHub does. Nothing is opened or checked online: the URLs are shown as text only.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Markdown: 'See [Docs](https://docs.example.org/start) and ![Logo](img/logo.png)' },
  expect: ['https://docs.example.org/start', 'img/logo.png', '2 URLs'],
};
