import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'grayscale-image',
  name: 'Grayscale Image',
  description: 'Turn a photo black and white using perceptual luminance, with a strength slider to keep some colour.',
  category: 'images',
  keywords: ['grayscale', 'greyscale', 'black and white', 'monochrome', 'desaturate', 'b&w'],
  aliases: ['hitam putih', 'foto hitam putih', 'greyscale'],
  icon: 'contrast',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'grayscale' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each pixel becomes the same grey on all three channels: <code>0.2126 R + 0.7152 G + 0.0722 B</code> (the Rec. 709 luminance weights, the same ones CSS <code>grayscale()</code> uses), so greens look as bright as they do in colour and blues stay dark.</p><p>Below 100 % strength the grey is blended with the original for a muted, partly desaturated look. Transparency is kept.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-grayscale.png', '96 × 64'] };
