import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'color-tools',
  name: 'Colour Picker and Converter',
  description: 'Pick a colour and get HEX, RGB, HSL, HWB, HSV, CMYK, OKLab and OKLCH, plus the nearest CSS colour name.',
  category: 'design',
  keywords: ['color', 'colour', 'picker', 'hex', 'rgb', 'hsl', 'hwb', 'hsv', 'cmyk', 'oklch', 'oklab', 'converter', 'named colors'],
  aliases: ['color picker', 'hex to rgb', 'rgb to hex', 'hex to hsl', 'color converter', 'konversi warna', 'pemilih warna'],
  icon: 'pipette',
  related: ['contrast-checker', 'palette-generator', 'gradient-generator', 'random-color'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Type any CSS colour (hex, <code>rgb()</code>, <code>hsl()</code>, <code>hwb()</code>, <code>oklab()</code>, <code>oklch()</code> or one of the 148 CSS names) or use the picker. Everything is converted through sRGB:</p>
<ul>
<li><strong>HSL, HSV, HWB</strong> are the standard cylinder forms of sRGB (CSS Color 4 formulas).</li>
<li><strong>CMYK</strong> is the naive device-independent formula <code>K = 1 − max(R, G, B)</code>, <code>C = (1 − R − K) ÷ (1 − K)</code>; real print output depends on the printer's ICC profile.</li>
<li><strong>OKLab and OKLCH</strong> use Björn Ottosson's matrices on linear sRGB. Colours typed in OKLCH that fall outside sRGB are clipped to the nearest channel values.</li>
<li>The nearest name is the CSS named colour with the smallest distance in OKLab.</li>
</ul>
<p>Contrast against white and black is the WCAG 2.x ratio. Values are rounded for display.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Colour: '#ff8800' },
  expect: ['rgb(255, 136, 0)', 'hsl(32, 100%, 50%)', 'darkorange'],
};
