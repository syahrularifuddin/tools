import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'batch-rotate',
  name: 'Batch Rotate Images',
  description: 'Rotate or straighten many images at once by the same angle and download a ZIP.',
  category: 'images',
  keywords: ['batch', 'bulk', 'rotate', 'images', 'zip', 'turn'],
  aliases: ['putar banyak gambar', 'bulk rotate'],
  icon: 'images',
  related: ['image-rotate', 'batch-crop', 'image-transform'],
  engine: 'image-transform',
  props: { mode: 'rotate', batch: true },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Quarter turns swap width and height exactly. For a small straightening angle θ the image is either zoomed just enough to hide the empty corners, <code>z = max((W·|cos θ| + H·|sin θ|) / w, (W·|sin θ| + H·|cos θ|) / h)</code>, or the canvas grows to the rotated bounding box <code>w·|cos θ| + h·|sin θ|</code> and the corners are filled with a colour.</p>
<p>Flips mirror the pixels. A ratio crop takes the largest area of that shape, placed at the centre or an edge. The frame adds a solid border. Files keep their format; everything runs in your browser.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.webp'] }, expect: ['2 of 2 ready', '64 × 96'] };
