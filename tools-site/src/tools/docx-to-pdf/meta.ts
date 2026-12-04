import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'docx-to-pdf',
  name: 'Word to PDF',
  description: 'Convert a Word .docx document into a PDF in your browser: text, headings, lists and tables kept.',
  category: 'pdf',
  keywords: ['docx', 'word', 'pdf', 'convert', 'document', 'office'],
  aliases: ['word ke pdf', 'docx ke pdf', 'docx to pdf', 'convert word to pdf'],
  icon: 'file-type',
  related: ['html-to-pdf', 'markdown-to-pdf', 'pdf-viewer'],
  engine: 'html-to-pdf',
  props: { source: 'docx' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The .docx file is opened in this tab with <code>mammoth</code>, which reads its paragraphs, heading styles, bold and italic text, lists and tables and turns them into HTML. That HTML is cleaned with <code>DOMPurify</code> and laid out page by page with <code>pdf-lib</code>, with words wrapped to the page and headings kept with the text that follows them.</p>
<ul><li>This keeps the content and structure, not the exact Word layout: fonts, colours, columns, headers/footers and images are not reproduced.</li><li>Standard PDF fonts cover Western European characters; anything else becomes "?" and is counted.</li><li>Old binary .doc files are not supported; save them as .docx first.</li></ul>
<p>The document is never uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'Word document': 'sample.docx' }, expect: ['sample.pdf', '1 page', 'Hello Word document'] };
