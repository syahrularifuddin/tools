import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-crop',
  name: 'PDF Crop',
  description: 'Trim PDF pages by margins in millimetres, or cut away white space automatically. Nothing is uploaded.',
  category: 'pdf',
  keywords: ['pdf', 'crop', 'trim', 'margins', 'white space', 'cut', 'auto crop'],
  aliases: ['potong pdf', 'crop halaman pdf', 'trim pdf margins'],
  icon: 'crop',
  related: ['pdf-margins', 'pdf-resize', 'pdf-n-up', 'pdf-rotate'],
  engine: 'pdf-n-up',
  props: { mode: 'crop' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>Margins</strong>: the amounts are cut from each side as the page is shown on screen (rotated pages included), converted with <code>points = mm × 72 ÷ 25.4</code>.</p>
<p><strong>Trim white space</strong>: every page is drawn small in this tab, the outermost non-white pixels are found, and the page is cut to that area plus the padding. Blank pages are left alone.</p>
<p>Cropping sets the page's media and crop boxes, which is what viewers and printers show. The content outside is hidden, not removed: to really delete it, use the redact tool.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, click: ['Crop pages'], expect: ['sample-cropped.pdf', 'Page 1 is now 190 × 277 mm'] };
