import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'viewport-units',
  name: 'Viewport Units Converter',
  description: 'Convert vw, vh, vmin, vmax, svh, lvh and dvh to px, and generate fluid clamp() font sizes.',
  category: 'design',
  keywords: ['vw', 'vh', 'vmin', 'vmax', 'svh', 'lvh', 'dvh', 'viewport', 'css', 'clamp', 'fluid typography', 'responsive'],
  aliases: ['vw to px', 'px to vw', 'clamp generator', 'fluid type calculator'],
  icon: 'smartphone',
  related: ['px-rem-converter', 'resolution-calculator', 'grid-8px'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>One viewport unit is 1% of a viewport dimension: <code>1vw = width ÷ 100</code>, <code>1vh = height ÷ 100</code>, <code>vmin</code> and <code>vmax</code> use the smaller and larger side. On mobile, browser toolbars come and go, so CSS has three heights: <code>lvh</code> (large, toolbars hidden, what <code>vh</code> uses), <code>svh</code> (small, toolbars shown) and <code>dvh</code> (whichever is current). Here the height you enter is the large viewport, svh subtracts the toolbar height, and dvh is taken with the toolbars showing.</p>
<p>"Use my current viewport" measures this browser: the width is <code>window.innerWidth</code> (which, like 100vw, includes a scrollbar) and the heights come from hidden <code>100lvh</code> and <code>100svh</code> elements.</p>
<p>clamp() is a straight line between two points: <code>slope = (max size − min size) ÷ (max viewport − min viewport)</code>, <code>intercept = min size − slope × min viewport</code>, giving <code>clamp(min, intercept rem + slope × 100 vw, max)</code>. Sizes in rem are divided by the root font size, so the text still follows the user's browser font setting.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Viewport width': '1000', Value: '37' }, expect: '370px' };
