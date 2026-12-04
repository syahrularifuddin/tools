import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pdf-images',
  name: 'Extract Images from PDF',
  description: 'Find the pictures embedded in a PDF and save them as PNG files, one by one or as a ZIP.',
  category: 'pdf',
  keywords: ['pdf', 'images', 'extract', 'pictures', 'photos', 'png', 'image', 'zip', 'export images'],
  aliases: ['ambil gambar pdf', 'ekstrak gambar pdf', 'pdf image extractor', 'save images from pdf'],
  icon: 'images',
  related: ['pdf-to-images', 'pdf-to-png', 'pdf-to-text'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>PDF.js reads each page's drawing instructions in this tab and picks out the ones that paint an image (image objects, inline images and image masks). Each image is decoded at the pixel size stored in the PDF, not the size it is shown at on the page, and saved as a lossless PNG. An image used on several pages is listed once.</p>
<ul><li>Colour conversions (CMYK, ICC profiles) are done by PDF.js, so colours can differ slightly from the original file; JPEGs are re-saved as PNG, which is lossless but often larger.</li><li>Image masks are stencils painted with a colour the PDF sets elsewhere; they are saved as black on transparent.</li><li>Charts, shapes and text drawn as vectors are not images. To capture a whole page, use PDF to Images.</li></ul>`;

export const e2e: ToolExtras['e2e'] = { upload: { 'PDF file': 'sample.pdf' }, expect: ['No embedded images found.', '3 pages checked'] };
