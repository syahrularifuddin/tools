import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'film-grain',
  name: 'Film Grain',
  description: 'Add fine, film-like grain to a photo for a softer, analogue feel.',
  category: 'images',
  keywords: ['grain', 'noise', 'film', 'analog', 'texture', 'vintage'],
  aliases: ['efek grain', 'noise foto', 'film noise'],
  icon: 'film',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'grain' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A small random offset is added to each pixel, the same on red, green and blue, so the grain is neutral grey rather than coloured. The offsets follow a triangular distribution (the sum of two uniform numbers), which looks more like film than flat noise. The random sequence is fixed, so the preview and the download get the same grain.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-grain.png', '96 × 64'] };
