import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-resize',
  name: 'Image Resizer',
  description: 'Resize images by pixels or percent: fit inside, fill and crop, or exact size, with sharp downscaling.',
  category: 'images',
  keywords: ['resize', 'image', 'scale', 'pixels', 'width', 'height', 'shrink', 'percent', 'thumbnail'],
  aliases: ['ubah ukuran gambar', 'resize foto', 'image resizer', 'perkecil gambar'],
  icon: 'scaling',
  related: ['batch-resize', 'image-crop', 'image-compress', 'image-dimensions'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<ul><li><strong>Fit inside</strong>: scale <code>k = min(W / w, H / h)</code>, so the whole image fits in W × H and keeps its shape.</li><li><strong>Fill &amp; crop</strong>: <code>k = max(W / w, H / h)</code>, then the overflow is trimmed equally from both sides.</li><li><strong>Exact size</strong>: stretched to W × H.</li><li><strong>Percent</strong>: both sides times p / 100.</li></ul>
<p>Large reductions are done in halving steps (4000 → 2000 → 1000 → 800 px) with high-quality smoothing at each step, which avoids the jagged, shimmering look of a single big jump. Results are rounded to whole pixels.</p>
<p>"Same as original" keeps JPEG and WebP; GIF and BMP become PNG. Everything runs in your browser.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, fill: { Width: '48' }, expect: ['48 × 32', 'sample-resized.png'] };
