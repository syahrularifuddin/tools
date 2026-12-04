import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'markdown-to-pdf',
  name: 'Markdown to PDF',
  description: 'Convert Markdown or a .md file into a clean, paginated PDF with selectable text. Nothing is uploaded.',
  category: 'pdf',
  keywords: ['markdown', 'md', 'pdf', 'convert', 'readme', 'export', 'notes'],
  aliases: ['md to pdf', 'markdown ke pdf', 'readme to pdf'],
  icon: 'file-text',
  related: ['html-to-pdf', 'docx-to-pdf', 'markdown-editor'],
  engine: 'html-to-pdf',
  props: { source: 'markdown' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your Markdown is turned into HTML with <code>marked</code> (GitHub-flavoured: tables, task lists, fenced code), cleaned with <code>DOMPurify</code>, and laid out page by page with <code>pdf-lib</code>: headings, wrapped paragraphs, nested lists with hanging indents, quotes, code blocks on a grey background and table rows.</p>
<ul><li>Text stays real text in the PDF, so it can be selected and searched.</li><li>Standard PDF fonts keep the file small and cover Western European characters; others become "?" and are counted.</li><li>Images are left out; links can keep their address in brackets.</li></ul>
<p>Everything happens in this tab; the browser's print dialog is not involved.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Markdown file': 'sample.md' }, expect: ['sample.pdf', '1 page', 'Halo Tools'] };
