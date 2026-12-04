import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'emboss-image',
  name: 'Emboss Image',
  description: 'Give a photo a raised, stamped-metal relief look with adjustable depth.',
  category: 'images',
  keywords: ['emboss', 'relief', 'stamp', '3d', 'texture', 'filter'],
  aliases: ['efek timbul', 'emboss foto', 'relief'],
  icon: 'stamp',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'emboss' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A 3 × 3 kernel <code>[−2 −1 0; −1 0 1; 0 1 2]</code> (times the depth) is run over the greyscale image and 128 is added, so flat areas become mid-grey and edges turn light or dark depending on which way they face, as if lit from the top left.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-emboss.png', '96 × 64'] };
