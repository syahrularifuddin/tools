import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-transform',
  name: 'Image Transform',
  description: 'Rotate, straighten, flip, crop to a ratio and add a frame to one image or a whole batch.',
  category: 'images',
  keywords: ['rotate', 'flip', 'crop', 'frame', 'border', 'straighten', 'batch', 'transform', 'mirror'],
  aliases: ['edit gambar', 'putar dan potong gambar'],
  icon: 'repeat-2',
  related: ['image-rotate', 'image-flip', 'batch-crop', 'image-crop'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Quarter turns swap width and height exactly. For a small straightening angle θ the image is either zoomed just enough to hide the empty corners, <code>z = max((W·|cos θ| + H·|sin θ|) / w, (W·|sin θ| + H·|cos θ|) / h)</code>, or the canvas grows to the rotated bounding box <code>w·|cos θ| + h·|sin θ|</code> and the corners are filled with a colour.</p>
<p>Flips mirror the pixels. A ratio crop takes the largest area of that shape, placed at the centre or an edge. The frame adds a solid border. Files keep their format; everything runs in your browser.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, expect: ['2 of 2 ready', '64 × 96'] };
