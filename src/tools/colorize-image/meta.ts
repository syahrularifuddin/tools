import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'colorize-image',
  name: 'Colorize Image',
  description: 'Tint a photo with one colour while keeping its light and shade, like a toned print.',
  category: 'images',
  keywords: ['colorize', 'colourise', 'tint', 'tone', 'monochrome', 'hue'],
  aliases: ['beri warna foto', 'tint foto', 'colourise'],
  icon: 'paintbrush',
  related: ['image-effects', 'image-filters'],
  engine: 'image-effects',
  props: { effect: 'colorize', blurb: 'Choose a hue and how strong the colour is.' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each pixel keeps its lightness (its luminance) but takes the chosen hue and saturation, converted back from HSL to RGB. The result is a single-colour image: blue for a cold mood, amber for an old print, and so on.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample-colorize.png', '96 × 64'] };
