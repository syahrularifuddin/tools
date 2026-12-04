import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'image-palette',
  name: 'Image to Palette',
  description: 'Turn an image into a colour palette as CSS variables, SCSS, a Tailwind theme or JSON.',
  category: 'design',
  keywords: ['palette', 'image', 'css variables', 'tailwind', 'scss', 'theme', 'colors', 'colours', 'brand'],
  aliases: ['palet warna dari gambar', 'palette generator', 'image color palette'],
  icon: 'swatch-book',
  related: ['color-extractor', 'palette-generator', 'color-tools'],
  engine: 'color-extractor',
  props: { focus: 'code' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The image's main colours are found with k-means clustering on a scaled copy (transparent pixels skipped, fixed seed so results repeat), sorted from light to dark and written out as code: CSS custom properties in <code>:root</code>, SCSS variables, a Tailwind v4 <code>@theme</code> block (<code>--color-name-1</code> becomes the <code>bg-name-1</code> utility) or a JSON array. The variable name is turned into a safe lowercase-hyphen form.</p>`;

export const e2e: ToolExtras['e2e'] = { upload: { Image: 'sample.png' }, expect: ['colours found', '--brand-1: #'] };
