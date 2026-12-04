import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'add-text-to-image',
  name: 'Add Text to Image',
  description: 'Write text on photos with an outline and shadow, placed anywhere. Same text on a batch at once.',
  category: 'images',
  keywords: ['text', 'image', 'photo', 'write', 'type', 'overlay', 'label', 'font', 'outline'],
  aliases: ['tulis di foto', 'teks di gambar', 'text on photo'],
  icon: 'type',
  related: ['add-caption', 'meme-generator', 'image-watermark', 'social-image-maker'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The text size is a percentage of the image width, so the same settings look alike on a small and a large photo. Long lines wrap inside a margin of 4 % of the short side; line breaks you type are kept.</p>
<p>The position sliders place the text block in the free space: 0 % touches the left (or top) margin, 50 % centres it and 100 % touches the right (or bottom) margin, so it never runs off the edge. The outline is drawn behind the letters at the chosen share of the font size. Fonts are your system's own; nothing is downloaded or uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, fill: { Text: 'Hello' }, expect: ['96 × 64', 'sample-text.png'] };
