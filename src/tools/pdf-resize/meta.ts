import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-resize',
  name: 'PDF Page Resizer',
  description: 'Fit every PDF page onto A4, Letter, A3, A5 or Legal, scaled and centred. Runs in your browser.',
  category: 'pdf',
  keywords: ['pdf', 'resize', 'page size', 'a4', 'letter', 'a3', 'a5', 'legal', 'scale', 'paper'],
  aliases: ['ubah ukuran halaman pdf', 'pdf to a4', 'letter to a4'],
  icon: 'scaling',
  related: ['pdf-margins', 'pdf-crop', 'pdf-n-up', 'pdf-page-dimensions'],
  engine: 'pdf-n-up',
  props: { mode: 'resize' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each page gets the new paper size and its content is scaled by <code>s = min(new width ÷ old width, new height ÷ old height)</code>, then centred, so nothing is cut off or stretched. Links and form fields move with the content.</p>
<p>"As each page" keeps landscape pages landscape and portrait pages portrait. Paper sizes: A3 297 × 420 mm, A4 210 × 297, A5 148 × 210, Letter 8.5 × 11 in, Legal 8.5 × 14 in.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Resize pages'], expect: ['sample-resized.pdf', 'Page 1 is now 216 × 279 mm (Letter)'] };
