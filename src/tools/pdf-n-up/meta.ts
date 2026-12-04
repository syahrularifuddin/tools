import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-n-up',
  name: 'PDF N-up',
  description: 'Print 2, 4, 6, 8, 9 or 16 PDF pages on one sheet, with margins, gaps and borders. Nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'n-up', 'nup', 'pages per sheet', 'multiple pages', 'print', 'handout', '2-up', '4-up', 'imposition'],
  aliases: ['pdf multiple pages per sheet', 'beberapa halaman per lembar', 'pdf 2 in 1', 'pdf 4 in 1'],
  icon: 'layout-grid',
  related: ['pdf-booklet', 'pdf-resize', 'pdf-margins', 'pdf-crop', 'pdf-organizer'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each page is placed on new sheets as a scaled copy of the original (vector content stays sharp and text stays selectable). The tool tries every grid that holds the chosen count, on the sheet held upright and sideways, and keeps the one that draws the pages largest: 2 and 8 pages per sheet usually go on a landscape sheet, 4, 9 and 16 on a portrait one.</p>
<p>Pages keep their proportions: each is scaled by <code>min(cell width ÷ page width, cell height ÷ page height)</code> and centred in its cell, reading left to right, top to bottom. Rotated pages are drawn the way a viewer shows them. Links and form fields are not carried over.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Make N-up'], expect: ['sample-2-up.pdf', '3 pages → 2 pages'] };
