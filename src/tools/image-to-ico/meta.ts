import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-to-ico',
  name: 'Image to ICO',
  description: 'Convert a PNG, JPG, WebP or SVG into a Windows .ico file with the sizes you pick.',
  category: 'images',
  keywords: ['ico', 'icon', 'png to ico', 'jpg to ico', 'svg to ico', 'windows icon', 'favicon'],
  aliases: ['convert to ico', 'ico converter', 'png ke ico'],
  icon: 'file-image',
  engine: 'favicon-generator',
  props: { kind: 'ico' },
  related: ['favicon-generator', 'text-favicon'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your image is fitted into a square at each size you tick and saved as PNG data inside one .ico file. The file starts with a 6-byte header (type 1, the number of images), then a 16-byte entry per size giving its width, height, 32-bit colour, byte length and position. A width of 256 is stored as 0, as the format requires.</p>
<p>PNG inside ICO works in Windows Vista and later and in all browsers. Transparency is kept unless you fill the background.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['sample.ico', '4 sizes'] };
