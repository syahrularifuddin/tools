import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'halftone-generator',
  name: 'Halftone Generator',
  description: 'Recreate a photo as newspaper-style halftone dots, in black or in colour, with adjustable spacing.',
  category: 'images',
  keywords: ['halftone', 'dots', 'comic', 'newspaper', 'print', 'pop art', 'ben day'],
  aliases: ['efek titik', 'halftone foto', 'comic dots'],
  icon: 'circle-dot',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'halftone' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is divided into square cells (the dot spacing). Each cell's average darkness sets the area of one round dot at its centre, so the dot radius grows with the square root of the darkness; fully black cells are covered completely. Edges are anti-aliased. "In colour" draws each dot in its cell's average colour.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-halftone.png', '96 × 64'] };
