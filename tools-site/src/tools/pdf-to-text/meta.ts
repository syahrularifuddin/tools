import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-to-text',
  name: 'PDF to Text',
  description: 'Pull the text out of a PDF, line by line, for any page range. Copy it or save a .txt file.',
  category: 'pdf',
  keywords: ['pdf', 'text', 'extract', 'txt', 'convert', 'copy text', 'plain text'],
  aliases: ['pdf ke teks', 'ambil teks pdf', 'pdf text extractor', 'pdf to txt'],
  icon: 'file-text',
  related: ['pdf-to-html', 'pdf-word-counter', 'pdf-viewer'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>PDF.js reads the PDF's text layer in this tab. Each piece of text comes with a position and a font size, so the tool rebuilds the layout: pieces on the same baseline form a line, a gap wider than about 15 % of the font size becomes a space, and a vertical gap clearly larger than the usual line spacing (or a change of font size) starts a new paragraph, shown as a blank line.</p>
<ul><li><strong>Pages</strong>: a list like <code>1-3, 5, 8-</code>, or <code>odd</code>/<code>even</code>.</li><li><strong>Page separators</strong>: a <code>--- Page N ---</code> line before each page.</li></ul>
<p>Scanned PDFs are pictures of text with no text layer, so there is nothing to extract; this tool doesn't do OCR. Multi-column layouts come out in the order the PDF stores them, which is usually column by column.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['--- Page 3 ---', 'Sample A: page 2', 'Invoice number INV-0042'] };
