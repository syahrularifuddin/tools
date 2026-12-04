import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'og-image-maker',
  name: 'OG Image Maker',
  description: 'Open Graph preview images (1200 × 630) for links shared in chats and social feeds.',
  category: 'social',
  keywords: ['og', 'open graph', 'link preview', 'meta image', 'twitter card'],
  aliases: ['og image generator', 'gambar preview link'],
  icon: 'link',
  engine: 'social-image-maker',
  props: { size: 'og' },
  related: ['social-image-maker', 'background-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is drawn on a canvas in this page at 1200 × 630 px and saved as PNG or JPEG. Nothing is uploaded.</p>
<p>Text wraps at word boundaries inside the padding and shrinks to fit if it is too long. Fonts are your system's own, so no web fonts are fetched. Other platform sizes are in the Size menu.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Title: 'Launch day' }, expect: ['1200 × 630 px', 'og-image.png'] };
