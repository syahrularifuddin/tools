import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'golden-ratio',
  name: 'Golden Ratio Calculator',
  description: 'Split or extend a length by φ (1.618) and build a modular type scale with px, rem and CSS.',
  category: 'design',
  keywords: ['golden ratio', 'phi', '1.618', 'type scale', 'modular scale', 'typography', 'perfect fourth', 'major third'],
  aliases: ['golden section', 'phi calculator', 'modular scale generator', 'rasio emas'],
  icon: 'shell',
  related: ['aspect-ratio', 'px-rem-converter', 'grid-8px'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The golden ratio is <code>φ = (1 + √5) ÷ 2 ≈ 1.6180339887</code>. Splitting a length L gives a longer part <code>a = L ÷ φ</code> (about 61.8%) and a shorter part <code>b = L − a</code> (about 38.2%), so that <code>a ÷ b = (a + b) ÷ a = φ</code>. Extending multiplies by φ; reducing divides by it.</p>
<p>A modular type scale multiplies a base size by a ratio for each step: <code>size = base × ratio^step</code>, with negative steps for smaller text. Ratios come from musical intervals: minor second 16/15, major second 9/8, minor third 6/5, major third 5/4, perfect fourth 4/3, augmented fourth √2, perfect fifth 3/2, and the golden ratio φ. rem values assume a 16 px root; copied CSS is rounded to 4 decimals.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Length: '200' }, expect: ['123.607', '76.393'] };
