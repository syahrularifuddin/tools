import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'social-image-maker',
  name: 'Social Image Maker',
  description: 'Title cards for link previews, posts, stories, headers and thumbnails at each platform’s size. PNG or JPEG.',
  category: 'social',
  keywords: ['social', 'image', 'og', 'open graph', 'banner', 'thumbnail', 'post', 'header', 'card'],
  aliases: ['social media image', 'post image maker', 'gambar postingan'],
  icon: 'image',
  related: ['og-image-maker', 'youtube-thumbnail-image', 'instagram-post-image', 'background-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image is drawn on a canvas in this page at the platform's exact pixel size, then saved as PNG (sharp text) or JPEG (smaller with a photo).</p>
<ul>
<li>Text wraps at word boundaries inside the padded area. If it doesn't fit, title, subtitle and footer shrink together until they do.</li>
<li>Banners that platforms crop differently on phones and TVs (YouTube channel art, stories) keep text inside the area that is always shown: 1546 × 423 px in the centre of a YouTube banner, the middle 1420 px of a story.</li>
<li>Gradients follow CSS angles: 0° points up, 90° to the right. A background photo is cropped to fill, like <code>object-fit: cover</code>, and can be darkened for contrast.</li>
<li>Fonts are your system's own (no web fonts are downloaded), so the result looks slightly different on another computer.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Title: 'Launch day' }, expect: ['1200 × 630 px', 'og-image.png', 'kB'] };
