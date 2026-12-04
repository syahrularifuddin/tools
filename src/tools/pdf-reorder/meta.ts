import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-reorder',
  name: 'Reorder PDF Pages',
  description: 'Put PDF pages in a new order by typing it, like 3, 1, 2. Nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'reorder', 'order', 'rearrange', 'sort', 'move', 'pages'],
  aliases: ['urutkan halaman pdf', 'susun ulang pdf', 'rearrange pdf pages'],
  icon: 'list-ordered',
  related: ['pdf-organizer', 'pdf-reverse', 'pdf-extract', 'pdf-interleave'],
  engine: 'pdf-extract',
  props: { op: 'reorder' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Type the order you want. With <strong>Add pages I didn't list at the end</strong> on, <code>3, 1</code> on a 4-page file gives 3, 1, 2, 4; off, it gives 3, 1. To drag pages around instead, use the PDF Organizer.</p><p>Page lists use the numbers as they appear in the file: <code>1-3, 5, 8-</code> (8 to the end), <code>-4</code> (1 to 4), <code>5-2</code> (backwards), <code>odd</code>, <code>even</code>.</p><p>Pages are copied into a new PDF with pdf-lib in this tab; nothing is uploaded. Page content, fonts, images and links on the page stay as they are. Bookmarks and interactive form fields are not carried over (filled-in values stay visible). A password-protected PDF opens with its password and the new file has none.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: {'PDF file': 'sample.pdf'}, fill: {'New page order': '3, 1'}, click: ['Reorder pages'], expect: ['sample-reordered.pdf', '3 pages → 3 pages'] };
