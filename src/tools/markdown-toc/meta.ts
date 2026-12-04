import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'markdown-toc',
  name: 'Markdown TOC Generator',
  description: 'Build a table of contents from Markdown headings, with GitHub-style anchor links.',
  category: 'text',
  keywords: ['markdown', 'toc', 'table of contents', 'headings', 'anchors', 'readme', 'github'],
  aliases: ['markdown table of contents', 'readme toc', 'daftar isi markdown'],
  icon: 'table-of-contents',
  related: ['markdown-editor', 'markdown-formatter', 'markdown-link-extractor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Headings are lines starting with one to six <code>#</code>, or a line underlined with <code>===</code> (level 1) or <code>---</code> (level 2). Lines inside fenced code blocks are skipped.</p>
<p>Anchors follow GitHub's rule: the heading's visible text (links, emphasis and code ticks removed) is lowercased, punctuation and emoji are dropped, and each space becomes <code>-</code>. A repeated heading gets <code>-1</code>, <code>-2</code> and so on, so <code>## FAQ</code> twice links to <code>#faq</code> and <code>#faq-1</code>.</p>
<p>Items are indented relative to the highest level included. "Document with TOC" puts the list between <code>&lt;!-- toc --&gt;</code> and <code>&lt;!-- tocstop --&gt;</code>, so running it again replaces the old one.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Markdown: '# A\n## Hello World\n## Hello World' }, expect: '(#hello-world-1)' };
