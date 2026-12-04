import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-compare',
  name: 'Compare Images',
  description: 'Compare two images with a slider, side by side or as a difference map, with a similarity score.',
  category: 'images',
  keywords: ['compare', 'diff', 'difference', 'before after', 'slider', 'similarity', 'psnr', 'visual regression'],
  aliases: ['bandingkan gambar', 'beda gambar', 'image diff', 'before and after'],
  icon: 'columns-2',
  related: ['image-effects', 'image-compress', 'pdf-compare'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Both images are drawn at the first image's size (scaled down to at most 4 megapixels for the comparison); if the second has another size it is stretched to match, and the page says so. Then every pixel is compared channel by channel (red, green, blue, alpha).</p>
<ul><li><strong>Changed pixels</strong>: pixels where any channel differs by more than the tolerance. A tolerance around 16 ignores JPEG noise; 0 counts every change.</li>
<li><strong>Similarity</strong>: <code>1 − mean absolute difference / 255</code>.</li>
<li><strong>PSNR</strong>: <code>10 · log10(255² / MSE)</code> in dB; above about 40 dB differences are hard to see, identical images have no finite PSNR.</li></ul>
<p>The difference map shows the first image faded, with changed pixels in red. All work runs in this tab, in a background worker.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'First image': 'sample.png', 'Second image': 'sample.webp' }, expect: ['Similarity', 'PSNR', 'Changed pixels'] };
