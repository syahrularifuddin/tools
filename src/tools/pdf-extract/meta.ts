import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-extract',
  name: 'Extract PDF Pages',
  description: 'Save chosen pages of a PDF, in the order you list them, as a new PDF. Runs in your browser.',
  category: 'pdf',
  keywords: ['pdf', 'extract', 'pages', 'select', 'pick', 'save pages', 'range'],
  aliases: ['ekstrak halaman pdf', 'ambil halaman pdf', 'pdf page extractor'],
  icon: 'file-output',
  related: ['pdf-split', 'pdf-delete-pages', 'pdf-organizer', 'pdf-extract-odd-even'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Type the pages you want; they go into the new file in the order you list them, so <code>3, 1</code> puts page 3 first.</p><p>Page lists use the numbers as they appear in the file: <code>1-3, 5, 8-</code> (8 to the end), <code>-4</code> (1 to 4), <code>5-2</code> (backwards), <code>odd</code>, <code>even</code>.</p><p>Pages are copied into a new PDF with pdf-lib in this tab; nothing is uploaded. Page content, fonts, images and links on the page stay as they are. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). A password-protected PDF opens with its password and the new file has none.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: {'PDF file': 'sample.pdf'}, fill: {'Pages to extract': '1, 3'}, click: ['Extract pages'], expect: ['sample-extracted.pdf', '3 pages → 2 pages'] };
