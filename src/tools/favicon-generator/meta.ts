import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'favicon-generator',
  name: 'Favicon Generator',
  description: 'Make favicon.ico, PNG icons and a web manifest from an image or text, with the HTML to paste.',
  category: 'images',
  keywords: ['favicon', 'ico', 'icon', 'apple touch icon', 'webmanifest', 'site icon', 'png'],
  aliases: ['buat favicon', 'favicon maker', 'website icon'],
  icon: 'app-window',
  related: ['text-favicon', 'image-to-ico', 'app-icon-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each size is drawn separately on a canvas in this tab, so small icons stay sharp instead of being shrunk from one big picture. Text uses your system font.</p>
<p><code>favicon.ico</code> holds 16, 32 and 48 px images. It is written here byte by byte: a 6-byte header, one 16-byte entry per size, then the PNG data, a layout every current browser and Windows reads. The package adds 16 and 32 px PNGs, a 180 px Apple touch icon, 192 and 512 px icons for Android and installed web apps, and <code>site.webmanifest</code>.</p>
<p>Put the files at the root of your site and paste the HTML into the page head. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'Hi' }, expect: ['favicon.ico', 'site.webmanifest', 'kB'] };
