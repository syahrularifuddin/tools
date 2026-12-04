import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-watermark',
  name: 'Watermark Images',
  description: 'Stamp text or your logo on photos, in a corner or tiled across, with adjustable opacity. Batch and ZIP.',
  category: 'images',
  keywords: ['watermark', 'logo', 'copyright', 'stamp', 'protect', 'batch', 'image', 'photo'],
  aliases: ['tanda air', 'watermark foto', 'add logo to photo'],
  icon: 'stamp',
  related: ['add-text-to-image', 'image-border', 'remove-metadata'],
  engine: 'add-text-to-image',
  props: { mode: 'watermark' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The mark's width is a percentage of each image's width; text is scaled so its line is exactly that wide, a logo keeps its own proportions. Placed once, it sits at one of nine positions with a margin measured on the short side.</p>
<p>Tiled, copies are laid on a grid centred on the image and turned by the angle; the spacing is a share of the mark's width, and only copies that touch the image are drawn. Opacity applies to every copy. The logo is read in this tab and never uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: 'sample.png' }, fill: { 'Watermark text': '© Halo' }, expect: ['96 × 64', 'sample-watermarked.png'] };
