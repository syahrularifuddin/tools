import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-flip',
  name: 'Flip Image',
  description: 'Mirror an image horizontally or vertically, for selfies, text in mirrors or design layouts.',
  category: 'images',
  keywords: ['flip', 'mirror', 'horizontal', 'vertical', 'reverse', 'selfie', 'image'],
  aliases: ['balik gambar', 'mirror foto', 'cermin gambar'],
  icon: 'flip-horizontal-2',
  related: ['image-rotate', 'image-transform', 'image-crop'],
  engine: 'image-transform',
  props: { mode: 'flip' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Quarter turns swap width and height exactly. For a small straightening angle θ the image is either zoomed just enough to hide the empty corners, <code>z = max((W·|cos θ| + H·|sin θ|) / w, (W·|sin θ| + H·|cos θ|) / h)</code>, or the canvas grows to the rotated bounding box <code>w·|cos θ| + h·|sin θ|</code> and the corners are filled with a colour.</p>
<p>Flips mirror the pixels. A ratio crop takes the largest area of that shape, placed at the centre or an edge. The frame adds a solid border. Files keep their format; everything runs in your browser.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, expect: ['96 × 64', 'sample-edited.png'] };
