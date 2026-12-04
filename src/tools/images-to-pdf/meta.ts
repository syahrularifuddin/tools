import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'images-to-pdf',
  name: 'Images to PDF',
  description: 'Combine JPG, PNG, WebP and other images into one PDF, one image per page, with page size and margins.',
  category: 'pdf',
  keywords: ['images', 'image', 'jpg', 'jpeg', 'png', 'webp', 'photos', 'scan', 'pdf', 'convert', 'combine'],
  aliases: ['jpg to pdf', 'png to pdf', 'gambar ke pdf', 'foto ke pdf', 'image to pdf'],
  icon: 'images',
  related: ['text-to-pdf', 'pdf-to-images', 'pdf-merge', 'pdf-compress'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each image becomes one page, in the order of the list. PNG and JPEG files are embedded as they are, so they keep their quality and size; JPEGs whose camera rotation tag says "turn me" and other formats (WebP, GIF, BMP, SVG) are first drawn on a canvas with the rotation applied and stored as JPEG or PNG.</p>
<ul><li><strong>Fit</strong>: as large as fits inside the margins, whole image visible.</li><li><strong>Fill page</strong>: covers the area inside the margins; edges that stick out are cut off.</li><li><strong>Original size</strong>: 96 pixels per inch (<code>1 px = 0.75 pt</code>), shrunk only if it would not fit.</li></ul>
<p>"Fit to image" makes each page the image's size at 96 pixels per inch plus the margins. With paper sizes, "Auto" turns the page to landscape for wide images. Everything runs in this tab with pdf-lib; nothing is uploaded.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, click: ['Create document'], expect: ['images.pdf', '2 pages'] };
