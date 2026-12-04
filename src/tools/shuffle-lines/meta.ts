import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'shuffle-lines',
  name: 'Shuffle Lines',
  description: 'Put lines in a random order with a fair, cryptographically random shuffle.',
  category: 'text',
  keywords: ['shuffle', 'random order', 'randomize', 'randomise'],
  aliases: ['acak baris', 'random list order'],
  icon: 'shuffle',
  related: ['text-cleaner', 'remove-duplicate-lines', 'sort-lines', 'reverse-lines'],
  engine: 'text-cleaner',
  props: { preset: 'shuffle' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Lines are shuffled with the Fisher–Yates algorithm using the browser's cryptographic random number generator, so every order is equally likely. Press "Shuffle again" for a new order.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'x1\nx2\nx3\nx4\nx5' }, expect: '5 lines in, 5 lines out' };
