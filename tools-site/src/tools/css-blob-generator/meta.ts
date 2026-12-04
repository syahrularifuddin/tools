import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'css-blob-generator',
  name: 'CSS Blob Generator',
  description: 'Random organic blob shapes made with one border-radius rule, in a solid colour or gradient.',
  category: 'design',
  keywords: ['blob', 'css', 'border-radius', 'organic shape', 'shape generator', 'fancy border radius'],
  aliases: ['blob maker', 'bentuk blob', 'fancy border radius'],
  icon: 'egg',
  related: ['border-radius', 'gradient-generator', 'css-pattern-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>CSS <code>border-radius</code> accepts eight values: four horizontal radii, a slash, then four vertical radii, each for the top-left, top-right, bottom-right and bottom-left corners. Unequal values turn a box into a soft, irregular shape.</p>
<p>New blob draws four numbers within 50% ± wobble and pairs each with its complement, so the two radii along every edge add up to exactly 100%. The curves then meet without flat stretches. Randomness comes from <code>crypto.getRandomValues</code>.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Width: '300' },
  expect: ['width: 300px', 'border-radius: 58% 42% 33% 67% / 55% 31% 69% 45%'],
};
