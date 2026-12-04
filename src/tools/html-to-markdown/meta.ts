import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'html-to-markdown',
  name: 'HTML to Markdown',
  description: 'Turn HTML into clean Markdown, including tables and strikethrough. Paste markup or open a file.',
  category: 'text',
  keywords: ['html', 'markdown', 'convert', 'md', 'turndown', 'web page'],
  aliases: ['html to md', 'html converter'],
  icon: 'file-type',
  related: ['markdown-to-html', 'markdown-formatter', 'markdown-editor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The HTML is parsed by your browser into an inert document (nothing in it runs or loads) and walked by <code>turndown</code>, which writes the Markdown for each element: headings, paragraphs, links, emphasis, lists, quotes, code and images. Tables become GitHub-style pipe tables (the first row is the header, and <code>|</code> inside cells is escaped), and <code>&lt;del&gt;</code>/<code>&lt;s&gt;</code> become <code>~~strikethrough~~</code>.</p>
<p>Scripts, styles and the page head are dropped. Characters that would change meaning in Markdown, such as a leading <code>1.</code> or a stray <code>*</code>, are escaped with a backslash.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { HTML: '<h2>Hi there</h2><p><strong>bold</strong> move</p>' }, expect: ['## Hi there', '**bold** move'] };
