import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'border-radius',
  name: 'CSS Border Radius Generator',
  description: 'Round each corner separately, in px or %, with elliptical corners and the shortest border-radius CSS.',
  category: 'design',
  keywords: ['border-radius', 'rounded corners', 'css', 'radius', 'elliptical', 'shape'],
  aliases: ['border radius generator', 'sudut membulat', 'rounded corners css'],
  icon: 'square-round-corner',
  related: ['css-shadow', 'css-blob-generator', 'css-button-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>border-radius</code> takes up to four values in the order top-left, top-right, bottom-right, bottom-left. Missing values copy the opposite corner, so <code>8px 16px</code> means 8 px for top-left and bottom-right and 16 px for the other two. The tool always writes the shortest form that means the same thing.</p>
<p>Elliptical corners have a horizontal and a vertical radius, written after a slash: <code>30px / 10px</code> gives every corner a 30 px wide, 10 px tall curve. Percentages are relative to the box's width (horizontal) and height (vertical), so <code>50%</code> turns a square into a circle.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'All corners': '30' }, expect: 'border-radius: 30px;' };
