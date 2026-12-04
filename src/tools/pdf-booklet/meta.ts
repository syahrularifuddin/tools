import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-booklet',
  name: 'PDF Booklet Maker',
  description: 'Rearrange a PDF into a fold-and-staple booklet: two pages per side in printing order. In your browser.',
  category: 'pdf',
  keywords: ['pdf', 'booklet', 'saddle stitch', 'imposition', 'zine', 'fold', 'print', 'brochure'],
  aliases: ['buat buklet pdf', 'pdf booklet printing', 'booklet imposition'],
  icon: 'book-open',
  related: ['pdf-n-up', 'pdf-resize', 'pdf-organizer', 'pdf-page-numbers'],
  engine: 'pdf-n-up',
  props: { mode: 'booklet' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A saddle-stitched booklet is a stack of sheets folded once in the middle. The page count is rounded up to a multiple of 4 with blank pages, and each printed side gets two pages side by side on a landscape sheet: for 8 pages the sides are <code>8 | 1</code>, <code>2 | 7</code>, <code>6 | 3</code>, <code>4 | 5</code>.</p>
<p>Print the result double-sided, flipping on the short edge, keep the sheets in order, fold the stack in half and staple along the fold. Pages are scaled to fit half a sheet with their proportions kept.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Make booklet'], expect: ['sample-booklet.pdf', '3 pages → 2 pages'] };
