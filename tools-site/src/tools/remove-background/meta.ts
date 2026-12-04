import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'remove-background',
  name: 'Remove Background',
  description: 'Make a plain image background transparent by colour, with tolerance and soft edges. PNG out.',
  category: 'images',
  keywords: ['background', 'transparent', 'remove', 'png', 'cutout', 'alpha', 'flood fill'],
  aliases: ['hapus background', 'background remover', 'transparent background'],
  icon: 'eraser',
  related: ['remove-white-background', 'green-screen-remover', 'signature-extractor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each pixel's distance from the background colour is measured in RGB and scaled so <code>0</code> means identical and <code>100</code> means black versus white. Pixels within the tolerance become fully transparent; pixels within the feather band beyond it fade from transparent to opaque, which gives a soft edge.</p>
<p>With "Only background touching the edges" on, the tool starts from the image border and spreads only through matching pixels, so the same colour inside the subject is kept. This works for flat backgrounds such as studio white, solid colours and screenshots; it is not an AI cut-out for busy photos.</p>
<p>The image is decoded and processed in this tab (in a background worker) and saved as PNG, the common format with transparency.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-transparent.png', 'transparent ·'] };
