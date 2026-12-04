import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'instagram-story-image',
  name: 'Instagram Story Image',
  description: 'Story and Reels covers at 1080 × 1920 with text kept clear of the top and bottom bars.',
  category: 'social',
  keywords: ['instagram', 'story', 'reels', 'vertical', '9:16'],
  aliases: ['ig story maker', 'desain story ig'],
  icon: 'smartphone',
  engine: 'social-image-maker',
  props: { size: 'instagram-story' },
  related: ['social-image-maker', 'background-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is drawn on a canvas in this page at 1080 × 1920 px and saved as PNG or JPEG. Nothing is uploaded.</p>
<p>Text wraps at word boundaries inside the padding and shrinks to fit if it is too long. Fonts are your system's own, so no web fonts are fetched. Other platform sizes are in the Size menu.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Title: 'Launch day' }, expect: ['1080 × 1920 px', 'instagram-story.png'] };
