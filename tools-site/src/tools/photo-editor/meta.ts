import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'photo-editor',
  name: 'Photo Editor',
  description: 'Crop, rotate, adjust light and colour, add filters, text, shapes and drawings, then export. Undo any step.',
  category: 'images',
  keywords: ['photo', 'editor', 'image', 'crop', 'rotate', 'brightness', 'contrast', 'filter', 'draw', 'annotate', 'text', 'arrow'],
  aliases: ['edit foto', 'editor gambar', 'image editor', 'photo editor online'],
  icon: 'sliders-horizontal',
  related: ['image-effects', 'image-crop', 'add-text-to-image', 'image-transform'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Edits are kept as a list, never baked into the photo: the turn and flips, the crop, nine adjustment sliders, one filter and your marks (text, shapes, arrows, freehand lines). Undo and redo step through that list (<code>Ctrl/Cmd + Z</code>, <code>Shift + Ctrl/Cmd + Z</code>); a single slider drag or a run of arrow-key nudges counts as one step.</p>
<p>Pixels are processed in this order: exposure (±2 stops in linear light), brightness, contrast, highlights and shadows, saturation, temperature, tint, then the filter, then the vignette. Marks are drawn on top, so filters never touch them. The live preview works on a copy at most 900 px across in a background worker; the download repeats every step on the full-size photo (up to 50 megapixels).</p>
<p>"Same as original" keeps PNG, JPEG and WebP; other formats are saved as PNG. JPEG has no transparency, so see-through areas become white. Photo metadata (camera, GPS) is not copied. Nothing is uploaded.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.jpg' }, fill: { Brightness: '40' }, expect: ['Brightness +40', 'sample-edited.jpg', '96 × 64'] };
