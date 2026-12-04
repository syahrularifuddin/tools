import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-page-counter',
  name: 'PDF Page Counter',
  description: 'Count the pages in one or many PDFs at once, with a total. Files stay in your browser.',
  category: 'pdf',
  keywords: ['pdf', 'page', 'count', 'counter', 'pages', 'how many'],
  aliases: ['hitung halaman pdf', 'jumlah halaman pdf', 'count pdf pages'],
  icon: 'files',
  related: ['pdf-structure', 'pdf-page-dimensions', 'pdf-version', 'pdf-fonts'],
  engine: 'pdf-structure',
  props: { focus: 'count' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each PDF is opened in this tab with pdf.js, which reads the page tree and reports the page count. Several files are counted one after another and added up. Nothing is uploaded.</p><p>Password-protected files need their password before the pages can be counted; open them in the PDF Inspector.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF files': ['sample.pdf', 'sample-2.pdf'] }, expect: ['5 pages', 'in 2 files'] };
