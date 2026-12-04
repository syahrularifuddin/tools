import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-viewer',
  name: 'Image Viewer',
  description: 'Open images locally and zoom, pan and step through them with the keyboard. Nothing is uploaded.',
  category: 'images',
  keywords: ['viewer', 'view', 'open', 'zoom', 'pan', 'photos', 'gallery', 'browse'],
  aliases: ['lihat gambar', 'buka foto', 'photo viewer'],
  icon: 'zoom-in',
  related: ['image-metadata', 'image-dimensions', 'image-convert'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each image is decoded by the browser and drawn on a canvas the size of the viewer. Zooming keeps the point under the cursor fixed: the new offset is <code>cursor − (cursor − offset) × (new scale ÷ old scale)</code>. Images start fitted to the window and never enlarged past 100 %; far zoom shows crisp pixels.</p>
<p>Keys: ← and → previous and next, + and − zoom, 0 fit, 1 actual size. Double-click to fit. Files stay in this tab.</p>
`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.gif'] }, expect: ['1 / 2', '96 × 64 px'] };
