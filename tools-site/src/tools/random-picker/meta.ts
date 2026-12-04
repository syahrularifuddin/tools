import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'random-picker',
  name: 'Random Picker',
  description: 'Paste a list and pick fair winners or shuffle it, with an optional draw history.',
  category: 'random',
  keywords: ['random', 'picker', 'winner', 'raffle', 'giveaway', 'shuffle', 'list', 'lottery', 'draw', 'wheel'],
  aliases: ['undian', 'acak nama', 'pilih acak', 'name picker', 'list randomizer'],
  icon: 'shuffle',
  featured: false,
  related: ['random-number', 'dice-coin', 'random-name'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each non-blank line is one entry; a name listed twice has two chances. The list is shuffled with the Fisher–Yates algorithm, using your browser's cryptographic generator (<code>crypto.getRandomValues</code>) with rejection sampling, so every order is equally likely.</p>
<p>Picking <code>N</code> winners takes the first <code>N</code> of that shuffle: no entry can win twice in the same draw, and every entry has the same chance. Turn on "Remove picked items" to take winners out of the list for the next draw.</p>
<p>The history lives only on this page and is cleared when you leave it.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Items, one per line': 'Red\nGreen\nBlue' },
  expect: '3 items',
};
