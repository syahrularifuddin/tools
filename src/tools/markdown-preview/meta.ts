import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'markdown-preview',
  name: 'Markdown Preview',
  description: 'Open a .md file and read it rendered, with tables, task lists and code blocks. Nothing is uploaded.',
  category: 'text',
  keywords: ['markdown', 'md', 'viewer', 'preview', 'readme', 'render', 'open'],
  aliases: ['md viewer', 'markdown viewer', 'readme viewer'],
  icon: 'book-open',
  engine: 'markdown-editor',
  props: { mode: 'preview' },
  related: ['markdown-editor', 'markdown-to-html', 'markdown-toc'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The file is read in this tab with the File API, parsed as GitHub Flavored Markdown with <code>marked</code> and cleaned with <code>DOMPurify</code>. Scripts, styles, forms and embeds are removed, and images that point to other servers are not loaded (only embedded <code>data:</code> images show), so opening a file can't make this page contact anyone.</p>
<p>Edit the source under the drop zone to change the preview, then save the result as a standalone HTML file.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Markdown file': 'sample.md' }, expect: ['Runs locally', 'sample.md'] };
