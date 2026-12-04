import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-redact',
  name: 'Redact Image',
  description: 'Hide faces, names and numbers in a screenshot or photo with solid boxes, pixelation or blur.',
  category: 'images',
  keywords: ['redact', 'censor', 'hide', 'blur', 'pixelate', 'black box', 'privacy', 'screenshot', 'anonymize'],
  aliases: ['sensor gambar', 'sembunyikan data', 'blur wajah', 'censor image'],
  icon: 'square-dashed',
  related: ['image-pixelate', 'remove-metadata', 'text-redactor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each box is replaced in the image's pixels, then the whole image is encoded again, so the saved file carries no hidden layer and no metadata (EXIF, GPS, camera).</p>
<ul><li><strong>Solid</strong> fills the box with one colour. Nothing of the original is left; this is the safest choice for text.</li>
<li><strong>Pixelate</strong> splits the box into a few cells (at least 8 × 8 px each) and gives each cell its average colour. Only those averages remain.</li>
<li><strong>Blur</strong> pixelates the same way first and then blurs the cells, so the blur never sees the original pixels and can't be undone back to them.</li></ul>
<p>Small text under fine pixelation can sometimes be guessed by trying fonts until the blocks match; keep "Blocks across" low, or use Solid. Everything runs in this tab; the full-size image is processed in a background worker.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, click: ['Add box'], expect: ['1 area', 'sample-redacted.png'] };
