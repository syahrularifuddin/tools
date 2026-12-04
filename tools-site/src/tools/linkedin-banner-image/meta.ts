import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'linkedin-banner-image',
  name: 'LinkedIn Banner Image',
  description: 'Profile background banners for LinkedIn at 1584 × 396.',
  category: 'social',
  keywords: ['linkedin', 'banner', 'cover', 'profile', 'background'],
  aliases: ['linkedin cover'],
  icon: 'panel-top',
  engine: 'social-image-maker',
  props: { size: 'linkedin-banner' },
  related: ['social-image-maker', 'background-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is drawn on a canvas in this page at 1584 × 396 px and saved as PNG or JPEG. Nothing is uploaded.</p>
<p>Text wraps at word boundaries inside the padding and shrinks to fit if it is too long. Fonts are your system's own, so no web fonts are fetched. Other platform sizes are in the Size menu.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Title: 'Launch day' }, expect: ['1584 × 396 px', 'linkedin-banner.png'] };
