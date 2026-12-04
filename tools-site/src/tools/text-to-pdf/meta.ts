import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'text-to-pdf',
  name: 'Text to PDF',
  description: 'Turn plain text or a .txt file into a PDF with the font, size, margins and page size you choose.',
  category: 'pdf',
  keywords: ['text', 'txt', 'pdf', 'convert', 'plain text', 'notes', 'create'],
  aliases: ['txt to pdf', 'teks ke pdf', 'notepad to pdf'],
  icon: 'file-type',
  related: ['images-to-pdf', 'markdown-to-pdf', 'html-to-pdf', 'pdf-to-text'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each line of your text is wrapped at the right margin by measuring words with the chosen font's widths; a word longer than a line is split. Blank lines and leading spaces are kept, tabs become four spaces. A page holds <code>(page height − 2 × margin) ÷ (font size × line spacing)</code> lines, then a new page starts.</p>
<p>The PDF is written by pdf-lib in this tab with a standard font (Helvetica, Times or Courier), so the text stays selectable and searchable. These fonts cover Western European letters only; other characters (for example Chinese, Arabic or emoji) are replaced with <code>?</code>. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Text file': 'sample.txt' }, click: ['Create document'], expect: ['sample.pdf', '1 page'] };
