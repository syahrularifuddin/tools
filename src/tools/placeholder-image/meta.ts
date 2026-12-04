import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'placeholder-image',
  name: 'Placeholder Image',
  description: 'Dummy images of any size with your colours and label, as PNG, JPEG, WebP or SVG.',
  category: 'images',
  keywords: ['placeholder', 'dummy', 'mockup', 'image', 'size', 'svg', 'wireframe'],
  aliases: ['dummy image', 'gambar placeholder', 'placehold'],
  icon: 'square-dashed',
  related: ['social-image-maker', 'background-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A rectangle in the background colour with the label centred on it. With no text, the label is the size, e.g. <code>1200 × 630</code>. The font size is picked so the label fits within about 70 % of the width and 30 % of the height.</p>
<p>PNG, JPEG and WebP are drawn on a canvas; SVG is written as text with the same layout and stays sharp at any zoom. Everything is made in this page.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Width: '640', Height: '480' }, expect: ['placeholder-640x480.png', '640 × 480 px'] };
