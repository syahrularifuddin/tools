import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-filters',
  name: 'Photo Filters',
  description: 'Film-look filters for photos: vintage, faded, noir, warm, cool, vivid, lomo and dramatic.',
  category: 'images',
  keywords: ['filter', 'photo', 'film', 'vintage', 'instagram', 'look', 'retro', 'noir'],
  aliases: ['filter foto', 'efek foto', 'photo effects'],
  icon: 'aperture',
  related: ['image-effects', 'image-redact'],
  engine: 'image-effects',
  props: { effect: 'filter', blurb: 'Pick a look, then soften it with Strength.' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each look is a short chain of basic adjustments applied to every pixel: Vintage blends in sepia, lowers contrast, darkens the corners and adds light grain; Faded lifts the blacks and mutes colour; Noir is high-contrast black and white with a vignette; Warm and Cool shift the red–blue balance; Vivid boosts saturation and contrast; Lomo adds saturation, contrast and a strong vignette; Dramatic deepens shadows and pulls back highlights.</p><p>Strength blends the result with the original pixel by pixel. The preview is a scaled copy; the download is made at full size in a background worker and saved in the original format.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-vintage.png', '96 × 64'] };
