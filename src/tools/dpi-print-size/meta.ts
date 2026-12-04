import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'dpi-print-size',
  name: 'DPI & Print Size Calculator',
  description: 'How big an image prints at a DPI, how many pixels a print needs, and how it fits on A4 or Letter.',
  category: 'design',
  keywords: ['dpi', 'ppi', 'print size', 'print resolution', 'pixels to cm', 'pixels to inches', 'a4', '300 dpi', 'photo print'],
  aliases: ['pixels to print size', 'print size calculator', 'ukuran cetak'],
  icon: 'printer',
  related: ['resolution-calculator', 'aspect-ratio', 'px-rem-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>DPI (dots per inch, here the same as PPI) says how many image pixels go into one printed inch. So <code>print size = pixels ÷ DPI</code> inches, times 2.54 for centimetres or 25.4 for millimetres. That is also the largest print that keeps the chosen DPI.</p>
<p>The other way round, <code>pixels = size in inches × DPI</code>, rounded up to whole pixels. A4 (210 × 297 mm) at 300 DPI needs 2480 × 3508 px.</p>
<p>For each paper size the image is scaled to fit inside the sheet in whichever orientation is better, and the effective DPI is the smaller of <code>width px ÷ paper width</code> and <code>height px ÷ paper height</code>. Quality bands: 300+ excellent, 200+ good, 150+ fair, below that low.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Image width': '3000', 'Image height': '2000', Resolution: '300' },
  expect: '25.4 × 16.93 cm',
};
