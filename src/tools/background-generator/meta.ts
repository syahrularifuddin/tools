import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'background-generator',
  name: 'Background Generator',
  description: 'Gradient wallpapers and backgrounds with optional pattern and grain, at screen and social sizes. PNG out.',
  category: 'images',
  keywords: ['background', 'wallpaper', 'gradient', 'png', 'desktop', 'phone', 'grain', 'pattern'],
  aliases: ['wallpaper maker', 'gradient image', 'buat wallpaper'],
  icon: 'wallpaper',
  related: ['pattern-generator', 'noise-texture-generator', 'gradient-generator', 'social-image-maker'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is drawn on a canvas in three layers, then saved as PNG, JPEG or WebP. Nothing is uploaded.</p>
<ul>
<li><strong>Fill</strong>: a solid colour or a linear, radial or conic gradient. Angles follow CSS: 0° points up, 90° to the right.</li>
<li><strong>Pattern</strong>: one seamless tile (dots, grid, stripes, checks, zigzag, plus signs) repeated across the image at the opacity you choose.</li>
<li><strong>Grain</strong>: each pixel block is lightened or darkened by a random amount up to ±64 levels at 100 %. The randomness comes from a seeded generator, so the same seed gives the same grain.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Size: '1080x1080' }, expect: ['background-1080x1080.png', '1080 × 1080 px', 'kB'] };
