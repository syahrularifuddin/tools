import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-delete-blank',
  name: 'Remove Blank PDF Pages',
  description: 'Find blank pages in a PDF, check the list and remove them. Nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'blank', 'empty', 'white', 'pages', 'remove', 'delete', 'scan', 'clean'],
  aliases: ['hapus halaman kosong pdf', 'remove empty pages pdf'],
  icon: 'eraser',
  related: ['pdf-delete-pages', 'pdf-organizer', 'pdf-compress'],
  engine: 'pdf-extract',
  props: { op: 'delete-blank' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>Find blank pages</strong> draws each page with pdf.js at half size and counts pixels darker than light grey. <strong>No marks at all</strong> treats a page as blank only if almost no pixel has ink (0.002 %); <strong>Nearly white</strong> allows up to 0.3 % for specks and edge shadows on scans. The page list is filled in for you to check before removing.</p><p>Page lists use the numbers as they appear in the file: <code>1-3, 5, 8-</code> (8 to the end), <code>-4</code> (1 to 4), <code>5-2</code> (backwards), <code>odd</code>, <code>even</code>.</p><p>Pages are copied into a new PDF with pdf-lib in this tab; nothing is uploaded. Page content, fonts, images and links on the page stay as they are. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). A password-protected PDF opens with its password and the new file has none.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: {'PDF file': 'sample.pdf'}, fill: {'Pages to remove': '2'}, click: ['Remove pages'], expect: ['sample-cleaned.pdf', '3 pages → 2 pages'] };
