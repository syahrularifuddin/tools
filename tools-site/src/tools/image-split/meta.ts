import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-split',
  name: 'Split Image into Grid',
  description: 'Cut an image into a grid of tiles, like a 3 × 3 Instagram grid or a carousel strip, and download them as a ZIP.',
  category: 'images',
  keywords: ['split', 'grid', 'tiles', 'slice', 'cut', 'instagram grid', 'carousel', 'panorama', 'image'],
  aliases: ['image splitter', 'potong gambar grid', 'grid maker', 'image slicer'],
  icon: 'grid-3x3',
  related: ['image-combine', 'image-crop', 'contact-sheet'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Cut lines fall at <code>round(i × width ÷ columns)</code> and <code>round(i × height ÷ rows)</code>, so every pixel lands in exactly one tile and tiles differ by at most one pixel when the size doesn't divide evenly. Tiles are named by row and column (<code>photo-r1-c2.jpg</code>), keep the original format (GIF and BMP become PNG) and download together as a ZIP. Nothing is uploaded.</p>
<p>For an Instagram profile grid, post the tiles from the last one to the first, since the newest post appears top left.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, fill: { Rows: '2' }, expect: ['6 tiles · 32 × 32 px each', 'sample-r1-c1.png'] };
