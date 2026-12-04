import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'green-screen-remover',
  name: 'Green Screen Remover',
  description: 'Chroma-key a green or blue screen out of a photo, with tolerance, soft edges and spill control.',
  category: 'images',
  keywords: ['green screen', 'chroma key', 'blue screen', 'transparent', 'keying', 'spill'],
  aliases: ['chroma key', 'hapus green screen'],
  icon: 'wand-sparkles',
  engine: 'remove-background',
  props: { mode: 'chroma' },
  related: ['remove-background', 'remove-white-background'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Colours are compared in the YCbCr chroma plane (<code>Cb</code> and <code>Cr</code>), which ignores brightness, so shadows and creases on the screen key out along with the lit parts. Pixels within the tolerance of the key colour become transparent and the feather band fades them back in.</p>
<p>Spill reduction clamps the key's strongest channel (green on a green screen) to the larger of the other two on the pixels that remain, removing the green cast on hair and edges.</p>
<p>The frame is processed in this tab and saved as PNG.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'green-screen.png' }, expect: ['green-screen-transparent.png', 'transparent ·'] };
