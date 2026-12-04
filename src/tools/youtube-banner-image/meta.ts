import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'youtube-banner-image',
  name: 'YouTube Banner Image',
  description: 'Channel art at 2560 × 1440 with text inside the area every device shows.',
  category: 'social',
  keywords: ['youtube', 'banner', 'channel art', 'header'],
  aliases: ['channel art maker', 'banner youtube'],
  icon: 'tv',
  engine: 'social-image-maker',
  props: { size: 'youtube-banner' },
  related: ['social-image-maker', 'background-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is drawn on a canvas in this page at 2560 × 1440 px and saved as PNG or JPEG. Nothing is uploaded.</p>
<p>Text wraps at word boundaries inside the padding and shrinks to fit if it is too long. Fonts are your system's own, so no web fonts are fetched. Other platform sizes are in the Size menu.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Title: 'Launch day' }, expect: ['2560 × 1440 px', 'youtube-banner.png'] };
