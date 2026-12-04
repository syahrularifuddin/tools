import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'dice-coin',
  name: 'Dice Roller & Coin Flip',
  description: 'Roll any dice with notation like 3d6+2 (d4 to d100) or flip coins, with totals and history.',
  category: 'random',
  keywords: ['dice', 'roll', 'coin', 'flip', 'toss', 'd20', 'd6', 'rpg', 'heads', 'tails', 'dnd'],
  aliases: ['lempar dadu', 'lempar koin', 'dadu', 'coin toss', 'dice roller'],
  icon: 'dices',
  featured: false,
  related: ['random-number', 'random-picker'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Dice notation <code>NdX</code> means N dice with X sides each; <code>3d6+2</code> rolls three six-sided dice and adds 2. You can combine terms (<code>1d20+1d4-1</code>), and <code>d%</code> is a d100. The range and average shown are <code>N</code> to <code>N × X</code> and <code>N × (X + 1) / 2</code> per term, plus the modifier.</p>
<p>Each die is an independent draw from 1 to X using your browser's cryptographic generator (<code>crypto.getRandomValues</code>) with rejection sampling, so every face is equally likely. A coin is a draw of 0 or 1 the same way.</p>
<p>The short tumble animation is skipped if your system asks for reduced motion. History stays on this page only.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Dice notation': '3d6+2' },
  expect: 'Range 5–20 · average 12.5',
};
