import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-to-png',
  name: 'PDF to PNG',
  description: 'Save PDF pages as PNG images at the resolution you choose. Runs in your browser; nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'png', 'image', 'convert', 'pages', 'dpi'],
  aliases: ['pdf ke png', 'convert pdf to png'],
  icon: 'file-image',
  related: ['pdf-to-images', 'pdf-to-jpg', 'pdf-to-png', 'pdf-to-webp', 'pdf-screenshot'],
  engine: 'pdf-to-images',
  props: { format: 'png' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each page is drawn by pdf.js onto a canvas in this tab at <code>DPI ÷ 72</code> times its size in points, then saved as a lossless PNG. Nothing is uploaded.</p>
<p>PNG keeps text and line art sharp; files are larger than JPEG or WebP. 150 DPI suits screens, 300 DPI suits print. Several pages download together as a ZIP.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, fill: { Pages: '2' }, click: ['Convert pages'], expect: ['sample-page-2.png', '1 image'] };
