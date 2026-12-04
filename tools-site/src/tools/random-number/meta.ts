import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'random-number',
  name: 'Random Number Generator',
  description: 'Fair random numbers in any range, with decimals, no-repeat draws and sorting.',
  category: 'random',
  keywords: ['random', 'number', 'generator', 'rng', 'lottery', 'draw', 'integer'],
  aliases: ['angka acak', 'nomor acak', 'number picker'],
  icon: 'hash',
  featured: false,
  related: ['random-picker', 'dice-coin', 'random-name', 'random-color'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Numbers come from your browser's cryptographic generator (<code>crypto.getRandomValues</code>). Raw 32-bit values that would make some results more likely than others are thrown away and drawn again (rejection sampling), so every value in the range has exactly the same chance.</p>
<p>With decimals, the range is split into steps of <code>10^−places</code> (for 2 places: 0.01) and a step is drawn the same way, so 0.10 and 0.37 are equally likely.</p>
<p>"No repeats" uses Floyd's algorithm: it picks a uniformly random set of <code>k</code> values with only <code>k</code> draws, even from a range of billions, and the set is then shuffled (Fisher–Yates) so the order is random too.</p>
<p>Everything runs on your device; nothing is sent anywhere.</p>`;

export const e2e: ToolExtras['e2e'] = {
  expect: '1 number from 1 to 100',
};
