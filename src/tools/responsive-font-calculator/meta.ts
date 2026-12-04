import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'responsive-font-calculator',
  name: 'Responsive Font Size Calculator',
  description: 'See the font size and a suggested line height a clamp() gives at each viewport width.',
  category: 'design',
  keywords: ['responsive', 'font size', 'fluid typography', 'clamp', 'breakpoints', 'line height', 'viewport', 'css'],
  aliases: ['fluid font calculator', 'clamp checker', 'font size at breakpoint', 'ukuran font responsif'],
  icon: 'a-large-small',
  related: ['clamp-generator', 'type-scale', 'viewport-units', 'px-rem-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A fluid size is <code>clamp(min, intercept + slope × 100vw, max)</code>: a straight line in the viewport width, held between a floor and a ceiling. At each width the calculator works out <code>intercept + slope × width</code> and clamps it.</p>
<p>Paste your own clamp() (px, rem or vw; rem and em are multiplied by the root font size) or build one from a min and max size. Line heights are a rule of thumb: about 1.6 × the size for body text, easing to about 1.15 × for display sizes of 48 px and above, then rounded to the nearest 4 px so text sits on a 4 px baseline.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Min size': '16', 'Max size': '32', 'Viewport widths': '800' },
  expect: ['24px', '1.5rem'],
};
