import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'random-color',
  name: 'Random Colour Generator',
  description: 'Random colours as HEX, RGB and HSL, with pastel and vivid presets or your own hue ranges.',
  category: 'random',
  keywords: ['random', 'color', 'colour', 'palette', 'hex', 'rgb', 'hsl', 'pastel'],
  aliases: ['warna acak', 'random color generator', 'color picker'],
  icon: 'palette',
  featured: false,
  related: ['random-number', 'random-picker', 'random-name'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>With "Any", one of all 16,777,216 RGB colours is drawn with equal chance from your browser's cryptographic generator (<code>crypto.getRandomValues</code>, rejection sampling so there is no bias).</p>
<p>With a preset or custom ranges, a hue (whole degrees), saturation and lightness (whole percent) are each drawn uniformly from their range and converted from HSL to RGB. A hue range whose "from" is larger than its "to" (for example 330 to 30) wraps around through red.</p>
<p>The HSL shown is recalculated from the final RGB, so it can differ by a degree or a percent from the drawn value. Each swatch's label is black or white, whichever has the higher WCAG contrast ratio against the colour.</p>`;

export const e2e: ToolExtras['e2e'] = {
  expect: ['5 colours', 'rgb(', 'hsl('],
};
