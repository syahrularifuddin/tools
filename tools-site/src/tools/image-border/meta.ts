import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-border',
  name: 'Add Border to Image',
  description: 'Put a coloured border, padding, rounded corners and a soft shadow around images, one or many at once.',
  category: 'images',
  keywords: ['border', 'frame', 'padding', 'shadow', 'outline', 'margin', 'image', 'photo'],
  aliases: ['image frame', 'bingkai foto', 'border gambar'],
  icon: 'frame',
  related: ['rounded-corners', 'screenshot-studio', 'circle-crop', 'image-transform'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The new canvas is the image plus the border and the padding on each side: <code>width = w + 2 × (border + padding)</code>. The border's outer corner radius is the inner radius plus the border width, so the band keeps the same thickness around a curve.</p>
<p>The corner radius is a percentage of the image's short side, so a batch of different sizes gets the same look. The shadow is a blur drawn under the bordered image and shows in the padding. With a transparent background the result is a PNG; otherwise files keep their format. Everything runs in your browser.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, expect: ['176 × 144', 'sample-border.png'] };
