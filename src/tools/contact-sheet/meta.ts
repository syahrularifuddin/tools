import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'contact-sheet',
  name: 'Contact Sheet Maker',
  description: 'Lay out many photos as labelled thumbnails on one sheet. Choose columns, thumbnail size and background.',
  category: 'images',
  keywords: ['contact sheet', 'thumbnails', 'proof sheet', 'photo index', 'grid', 'overview', 'print'],
  aliases: ['thumbnail sheet', 'lembar kontak', 'photo grid'],
  icon: 'gallery-thumbnails',
  related: ['image-combine', 'image-split', 'image-viewer'],
  engine: 'image-combine',
  props: { mode: 'sheet' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each photo is fitted whole into a square cell of the thumbnail size, centred, with its file name underneath (shortened with … when it doesn't fit). The sheet is <code>columns × size + gaps + padding</code> wide; rows follow from the number of photos. The label colour switches between dark and light to stay readable on the background. Nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, expect: ['544 × 319', 'contact-sheet.png'] };
