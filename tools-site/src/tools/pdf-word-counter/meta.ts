import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-word-counter',
  name: 'PDF Word Counter',
  description: 'Count the words and characters in a PDF, page by page, with reading time. Nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'word count', 'words', 'characters', 'count', 'reading time', 'pages'],
  aliases: ['hitung kata pdf', 'jumlah kata pdf', 'pdf word count'],
  icon: 'whole-word',
  engine: 'pdf-to-text',
  props: { output: 'count' },
  related: ['pdf-to-text', 'word-counter', 'pdf-page-counter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>PDF.js reads the PDF's text layer in this tab and the lines are rebuilt from the text positions. Words are counted with the browser's word segmenter (<code>Intl.Segmenter</code>), so <code>INV-0042</code> counts as two words and <code>1.250.000</code> as one, and languages written without spaces are still split into words.</p>
<p>Reading time assumes 238 words per minute and speaking time 150. Characters are counted as you see them (grapheme clusters). Scanned PDFs have no text layer, so they count as zero words; this tool doesn't do OCR.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['33', '3 of 3 pages', 'Words per page'] };
