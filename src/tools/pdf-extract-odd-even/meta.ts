import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-extract-odd-even',
  name: 'Extract Odd or Even PDF Pages',
  description: 'Keep only the odd pages or only the even pages of a PDF, in your browser.',
  category: 'pdf',
  keywords: ['pdf', 'odd', 'even', 'pages', 'extract', 'duplex', 'scan'],
  aliases: ['halaman ganjil genap pdf', 'pdf odd pages', 'pdf even pages'],
  icon: 'columns-2',
  related: ['pdf-interleave', 'pdf-extract', 'pdf-split'],
  engine: 'pdf-extract',
  props: { op: 'odd-even' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Odd pages are 1, 3, 5…; even pages are 2, 4, 6…, counted as they appear in the file. Useful for printing on both sides by hand, or for separating front and back scans.</p><p>Pages are copied into a new PDF with pdf-lib in this tab; nothing is uploaded. Page content, fonts, images and links on the page stay as they are. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). A password-protected PDF opens with its password and the new file has none.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: {'PDF file': 'sample.pdf'}, click: ['Extract pages'], expect: ['sample-odd-pages.pdf', '3 pages → 2 pages'] };
