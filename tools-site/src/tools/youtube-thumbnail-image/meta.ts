import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'youtube-thumbnail-image',
  name: 'YouTube Thumbnail Image',
  description: 'Video thumbnails at 1280 × 720 with big readable titles, optional photo and darkening.',
  category: 'social',
  keywords: ['youtube', 'thumbnail', 'video', 'cover', '16:9'],
  aliases: ['thumbnail maker', 'thumbnail youtube'],
  icon: 'monitor-play',
  engine: 'social-image-maker',
  props: { size: 'youtube-thumbnail' },
  related: ['social-image-maker', 'background-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is drawn on a canvas in this page at 1280 × 720 px and saved as PNG or JPEG. Nothing is uploaded.</p>
<p>Text wraps at word boundaries inside the padding and shrinks to fit if it is too long. Fonts are your system's own, so no web fonts are fetched. Other platform sizes are in the Size menu.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Title: 'Launch day' }, expect: ['1280 × 720 px', 'youtube-thumbnail.png'] };
