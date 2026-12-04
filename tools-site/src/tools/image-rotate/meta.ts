import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-rotate',
  name: 'Rotate Image',
  description: 'Rotate images by 90°, 180° or 270°, or straighten a tilted photo by a fraction of a degree.',
  category: 'images',
  keywords: ['rotate', 'turn', 'straighten', 'angle', 'tilt', 'horizon', 'image'],
  aliases: ['putar gambar', 'rotate foto', 'luruskan foto'],
  icon: 'rotate-cw',
  related: ['image-flip', 'batch-rotate', 'image-crop', 'image-transform'],
  engine: 'image-transform',
  props: { mode: 'rotate' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Quarter turns swap width and height exactly. For a small straightening angle θ the image is either zoomed just enough to hide the empty corners, <code>z = max((W·|cos θ| + H·|sin θ|) / w, (W·|sin θ| + H·|cos θ|) / h)</code>, or the canvas grows to the rotated bounding box <code>w·|cos θ| + h·|sin θ|</code> and the corners are filled with a colour.</p>
<p>Flips mirror the pixels. A ratio crop takes the largest area of that shape, placed at the centre or an edge. The frame adds a solid border. Files keep their format; everything runs in your browser.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, expect: ['64 × 96', 'sample-edited.png'] };
