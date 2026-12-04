import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'add-caption',
  name: 'Add Caption to Image',
  description: 'Add a caption bar above or below a photo, with wrapped text and your own colours.',
  category: 'images',
  keywords: ['caption', 'bar', 'text', 'image', 'photo', 'label', 'title', 'subtitle'],
  aliases: ['keterangan foto', 'caption foto', 'photo caption'],
  icon: 'captions',
  related: ['add-text-to-image', 'meme-generator', 'image-border'],
  engine: 'add-text-to-image',
  props: { mode: 'caption' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The canvas grows by the caption bar: its height is the wrapped text (lines × 1.3 × text size) plus the padding above and below. Text size and padding are percentages of the image width, so a batch of photos gets matching bars. The photo itself is not scaled or covered.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, fill: { Caption: 'Sunset' }, expect: ['96 ×', 'sample-caption.png'] };
