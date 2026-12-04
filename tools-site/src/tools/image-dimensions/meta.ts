import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-dimensions',
  name: 'Image Dimensions',
  description: 'Width and height in pixels, aspect ratio, megapixels and print size of one or many images.',
  category: 'images',
  keywords: ['dimensions', 'size', 'width', 'height', 'pixels', 'resolution', 'aspect ratio', 'megapixels'],
  aliases: ['ukuran gambar', 'resolusi foto', 'image size checker'],
  icon: 'ruler',
  related: ['image-resize', 'image-metadata', 'aspect-ratio', 'dpi-print-size'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Sizes are read from the file header without decoding the picture: PNG IHDR, the JPEG frame header (SOF), GIF and BMP headers, WebP VP8/VP8L/VP8X, AVIF ispe. That is instant even for huge files. SVG and anything else is decoded once to measure it.</p>
<p>JPEGs whose EXIF orientation is 5–8 are stored sideways; the size shown is as displayed. The aspect ratio is reduced by the greatest common divisor (1920 × 1080 → 16:9); for awkward sizes the nearest common ratio within 1 % is shown too. Print size is <code>pixels ÷ dpi</code> inches (× 2.54 for cm).</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, expect: ['96 × 64 px', '3:2'] };
