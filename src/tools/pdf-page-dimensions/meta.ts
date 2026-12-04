import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-page-dimensions',
  name: 'PDF Page Size Checker',
  description: 'See every PDF page size in points, millimetres and inches, with paper names like A4 or Letter.',
  category: 'pdf',
  keywords: ['pdf', 'page', 'size', 'dimensions', 'a4', 'letter', 'paper', 'mm', 'inches', 'points'],
  aliases: ['ukuran halaman pdf', 'ukuran kertas pdf', 'pdf page size'],
  icon: 'ruler',
  related: ['pdf-structure', 'pdf-page-counter', 'pdf-version', 'pdf-fonts'],
  engine: 'pdf-structure',
  props: { focus: 'pages' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>PDF sizes are in points: 72 points = 1 inch = 25.4 mm, so millimetres = points × 25.4 / 72. Sizes are shown as displayed, after the page's rotation.</p><p>A paper name is given when both sides are within 2 points of a standard size (A0–A6, B4, B5, Letter, Legal, Tabloid, Executive), in portrait or landscape. Pages of the same size are grouped.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['A4 portrait', '209.9 × 297 mm', '3 pages'] };
