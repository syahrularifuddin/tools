import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-to-jpg',
  name: 'PDF to JPG',
  description: 'Save PDF pages as JPEG images at the resolution you choose. Runs in your browser; nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'jpg', 'image', 'convert', 'pages', 'dpi'],
  aliases: ['pdf ke jpg', 'convert pdf to jpg'],
  icon: 'file-image',
  related: ['pdf-to-images', 'pdf-to-jpg', 'pdf-to-png', 'pdf-to-webp', 'pdf-screenshot'],
  engine: 'pdf-to-images',
  props: { format: 'jpeg' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each page is drawn by pdf.js onto a canvas in this tab at <code>DPI ÷ 72</code> times its size in points, then saved as JPEG at the quality you set. Nothing is uploaded.</p>
<p>JPEG has no transparency, so pages get a white background. It suits scanned pages and photos; for crisp text and line art PNG is sharper. Several pages download together as a ZIP.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Convert pages'], expect: ['sample-page-1.jpg', '3 images'] };
