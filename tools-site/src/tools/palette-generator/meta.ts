import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'palette-generator',
  name: 'Colour Palette Generator',
  description: 'Harmonies, tints and shades, and a 50–950 colour scale from one colour, exported as CSS variables or JSON.',
  category: 'design',
  keywords: ['palette', 'color', 'colour', 'scheme', 'harmony', 'complementary', 'triadic', 'tints', 'shades', 'scale', 'tailwind', 'css variables'],
  aliases: ['color palette generator', 'color scheme', 'shades generator', 'palet warna'],
  icon: 'palette',
  related: ['color-tools', 'contrast-checker', 'gradient-generator', 'random-color'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<ul>
<li><strong>Harmonies</strong> rotate the hue on the HSL colour wheel and keep saturation and lightness: complementary +180°, analogous ±30°, triadic +120° and +240°, split complementary +150° and +210°, square every 90°. Monochromatic moves lightness by 15 and 30 points instead.</li>
<li><strong>Tints and shades</strong> mix the colour with white or black in sRGB, in 10 % steps.</li>
<li><strong>The 50–950 scale</strong> is built in OKLCH, where equal steps in lightness look equal. Each step has a fixed lightness (from 97 % for 50 to 26 % for 950) and a share of your colour's chroma; the step closest to your colour's lightness is your colour exactly. Colours that fall outside sRGB keep their lightness and hue and lose chroma until they fit.</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Base colour': '#ff0000' },
  expect: ['#00ffff', '--color-brand-500: #ff0000;'],
};
