import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-screenshot',
  name: 'PDF Screenshot',
  description: 'Select an area of a PDF page and save it as a sharp PNG at 72 to 600 dpi, or copy it.',
  category: 'pdf',
  keywords: ['pdf', 'screenshot', 'snapshot', 'crop', 'region', 'area', 'png', 'capture', 'clip'],
  aliases: ['tangkapan layar pdf', 'potong pdf ke gambar', 'pdf snipping'],
  icon: 'scan',
  related: ['pdf-to-png', 'pdf-to-images', 'pdf-viewer'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>pdf.js draws the page in this tab at the resolution you pick: pixels = points × dpi ÷ 72, so an A4 page (595 × 842 pt) at 150 dpi is about 1240 × 1754 px. The selected area is cut from that render and saved as a lossless PNG.</p>
<p>Because the page is redrawn from the PDF's vectors and text rather than captured from the screen, the result stays sharp at 300 or 600 dpi. Areas are measured in points from the top-left corner of the page as shown.</p>
<p>Nothing is uploaded. Very large renders are capped at 40 megapixels to keep the tab responsive.</p>`;

export const e2e: ToolExtras['e2e'] = {
  upload: { 'PDF file': 'sample.pdf' },
  fill: { Left: '72', Top: '72', Width: '144', Height: '36' },
  expect: ['sample-page-1-region.png', '300 × 75 px'],
};
