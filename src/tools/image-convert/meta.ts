import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-convert',
  name: 'Image Converter',
  description: 'Convert images between PNG, JPEG, WebP and AVIF, one or many at once, right in your browser.',
  category: 'images',
  keywords: ['convert', 'image', 'png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'bmp', 'svg', 'format'],
  aliases: ['konversi gambar', 'ubah format gambar', 'image format converter'],
  icon: 'file-image',
  related: ['batch-convert', 'image-compress', 'image-resize', 'batch-images'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The browser decodes your image (PNG, JPEG, WebP, GIF, BMP, AVIF or SVG; HEIC and TIFF where the browser supports them), draws it onto a canvas at full size and encodes it again in the format you choose. The file never leaves this tab.</p>
<ul><li><strong>PNG</strong>: lossless, keeps transparency; best for screenshots, logos and graphics.</li><li><strong>JPEG</strong>: lossy, no transparency (filled with the background colour); best for photos.</li><li><strong>WebP</strong>: lossy, keeps transparency, usually 25–35 % smaller than JPEG.</li><li><strong>AVIF</strong>: smaller still, offered only where your browser can save it.</li></ul>
<p>EXIF rotation is applied to the pixels; camera metadata is not copied. Animated GIFs keep their first frame.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, expect: ['sample.webp', '96 × 64'] };
