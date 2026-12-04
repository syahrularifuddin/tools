import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'spacing-calculator',
  name: 'Spacing Scale Calculator',
  description: 'Build spacing tokens from a base unit: px and rem values as CSS variables, JSON or Tailwind config.',
  category: 'design',
  keywords: ['spacing', 'tokens', 'design tokens', 'scale', 'margin', 'padding', 'gap', '8pt', 'rem', 'css variables', 'tailwind'],
  aliases: ['spacing scale', 'space tokens', 'spacing system', 'skala jarak'],
  icon: 'space',
  related: ['grid-8px', 'type-scale', 'px-rem-converter', 'clamp-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every token is <code>base unit × multiplier</code> in px, and <code>px ÷ root font size</code> in rem. Pick a preset (linear steps, a Tailwind-like 4 px scale, an 8-point grid, doubling, Fibonacci or t-shirt sizes) and edit the multipliers freely.</p>
<p>Token names are the multiplier with the dot written as a dash (<code>0.5</code> → <code>space-0-5</code>), or t-shirt names with <code>md</code> at 1×. Values are rounded to 4 decimals.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Base unit': '5' },
  expect: '--space-4: 1.25rem',
};
