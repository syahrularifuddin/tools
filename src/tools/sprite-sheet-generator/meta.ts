import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'sprite-sheet-generator',
  name: 'Sprite Sheet Generator',
  description: 'Pack images into one sprite sheet PNG with CSS classes and a JSON frame map.',
  category: 'images',
  keywords: ['sprite', 'sprite sheet', 'css sprites', 'texture atlas', 'spritesheet', 'game', 'icons', 'json'],
  aliases: ['css sprite generator', 'texture packer', 'gabung gambar'],
  icon: 'layout-grid',
  related: ['favicon-generator', 'gif-maker'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Images are placed in the order you add them: side by side (row), stacked (column), or in a grid whose cells are as big as the largest image. Padding goes between sprites only. The sheet is drawn on a canvas in this tab and saved as PNG, so transparency is kept.</p>
<p>The CSS gives each sprite a class named after its file, such as <code>.sprite-arrow-left</code>, with its width, height and a negative <code>background-position</code>. The JSON lists each frame's <code>x</code>, <code>y</code>, <code>w</code> and <code>h</code> plus the sheet size, for games and build tools. Sheets are capped at 16,384 px a side and 50 megapixels.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Images: ['sample.png', 'sample.jpg'] }, expect: ['2 sprites', '192 × 64', '.sprite-sample-2'] };
