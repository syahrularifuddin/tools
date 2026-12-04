import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-to-images',
  name: 'PDF to Images',
  description: 'Turn PDF pages into PNG, JPEG or WebP images at the resolution you choose, in your browser.',
  category: 'pdf',
  keywords: ['pdf', 'image', 'images', 'png', 'jpg', 'jpeg', 'webp', 'convert', 'pages', 'dpi', 'export'],
  aliases: ['pdf ke gambar', 'pdf to picture', 'pdf to photo'],
  icon: 'file-image',
  related: ['pdf-to-jpg', 'pdf-to-png', 'pdf-to-webp', 'pdf-screenshot', 'pdf-images'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each page is drawn by pdf.js onto a canvas in this tab, at <code>DPI ÷ 72</code> times the page's size in points (a PDF point is 1/72 inch), and saved in the format you pick. Nothing is uploaded.</p>
<ul><li><strong>PNG</strong>: lossless, sharp text, larger files.</li><li><strong>JPEG</strong>: smaller, good for scanned or photo pages.</li><li><strong>WebP</strong>: usually smaller than JPEG at the same quality.</li></ul>
<p>An A4 page at 150 DPI is about 1240 × 1754 pixels; at 300 DPI it is 2480 × 3508. Very large pages are scaled down to stay under 40 megapixels. Pages are white where the PDF has no background.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Convert pages'], expect: ['sample-page-1.png', '3 images'] };
