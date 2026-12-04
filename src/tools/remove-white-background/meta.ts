import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'remove-white-background',
  name: 'Remove White Background',
  description: 'Turn the white background of a logo, product photo or scan transparent. PNG out.',
  category: 'images',
  keywords: ['white', 'background', 'transparent', 'logo', 'product', 'png'],
  aliases: ['hapus background putih', 'white to transparent'],
  icon: 'eraser',
  engine: 'remove-background',
  props: { mode: 'white' },
  related: ['remove-background', 'signature-extractor'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Pixels close to pure white (<code>#ffffff</code>) become transparent. Tolerance sets how far from white still counts (raise it for off-white or JPEG noise); feather fades the edge so the cut-out blends on dark backgrounds.</p>
<p>By default only white connected to the image border is removed, so white details inside the subject stay. Everything runs in this tab and the result is saved as PNG.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'white-background.png' }, expect: ['white-background-transparent.png', 'transparent ·'] };
