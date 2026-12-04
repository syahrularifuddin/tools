import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'x-header-image',
  name: 'X Header Image',
  description: 'Profile header banners for X (1500 × 500) with your title, tagline and handle.',
  category: 'social',
  keywords: ['x', 'twitter', 'header', 'banner', 'profile'],
  aliases: ['twitter header', 'twitter banner'],
  icon: 'panel-top',
  engine: 'social-image-maker',
  props: { size: 'x-header' },
  related: ['social-image-maker', 'background-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is drawn on a canvas in this page at 1500 × 500 px and saved as PNG or JPEG. Nothing is uploaded.</p>
<p>Text wraps at word boundaries inside the padding and shrinks to fit if it is too long. Fonts are your system's own, so no web fonts are fetched. Other platform sizes are in the Size menu.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Title: 'Launch day' }, expect: ['1500 × 500 px', 'x-header.png'] };
