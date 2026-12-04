import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-to-webp',
  name: 'PDF to WebP',
  description: 'Save PDF pages as WebP images at the resolution you choose. Runs in your browser; nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'webp', 'image', 'convert', 'pages', 'dpi'],
  aliases: ['pdf ke webp', 'convert pdf to webp'],
  icon: 'file-image',
  related: ['pdf-to-images', 'pdf-to-jpg', 'pdf-to-png', 'pdf-to-webp', 'pdf-screenshot'],
  engine: 'pdf-to-images',
  props: { format: 'webp' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each page is drawn by pdf.js onto a canvas in this tab at <code>DPI ÷ 72</code> times its size in points, then saved as WebP at the quality you set. Nothing is uploaded.</p>
<p>WebP is usually 25–35 % smaller than JPEG at similar quality and is supported by current browsers. Several pages download together as a ZIP.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Convert pages'], expect: ['sample-page-1.webp', '3 images'] };
