import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-delete-pages',
  name: 'Delete PDF Pages',
  description: 'Remove pages from a PDF by number or range and keep the rest, in your browser.',
  category: 'pdf',
  keywords: ['pdf', 'delete', 'remove', 'pages', 'drop'],
  aliases: ['hapus halaman pdf', 'remove pages from pdf'],
  icon: 'file-minus',
  related: ['pdf-extract', 'pdf-delete-blank', 'pdf-organizer', 'pdf-split'],
  engine: 'pdf-extract',
  props: { op: 'delete' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every page except the ones you list is copied, in the original order. You can't delete every page.</p><p>Page lists use the numbers as they appear in the file: <code>1-3, 5, 8-</code> (8 to the end), <code>-4</code> (1 to 4), <code>5-2</code> (backwards), <code>odd</code>, <code>even</code>.</p><p>Pages are copied into a new PDF with pdf-lib in this tab; nothing is uploaded. Page content, fonts, images and links on the page stay as they are. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). A password-protected PDF opens with its password and the new file has none.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: {'PDF file': 'sample.pdf'}, fill: {'Pages to delete': '2'}, click: ['Delete pages'], expect: ['sample-pages-deleted.pdf', '3 pages → 2 pages'] };
