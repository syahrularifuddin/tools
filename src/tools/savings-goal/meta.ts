import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'savings-goal',
  name: 'Savings Goal Calculator',
  description: 'How long until you reach a savings target, or how much to save each month to get there in time.',
  category: 'finance',
  keywords: ['savings', 'goal', 'target', 'monthly deposit', 'how long', 'save', 'sinking fund'],
  aliases: ['target tabungan', 'tabungan', 'savings target'],
  icon: 'piggy-bank',
  featured: false,
  related: ['sip-calculator', 'compound-interest', 'inflation-calculator', 'rule-of-72'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The balance grows by the annual return divided by 12 each month (monthly compounding at <code>i = r / 12</code>), and the deposit is added at the <strong>end</strong> of each month.</p>
<p><strong>Time needed:</strong> the balance is simulated month by month until it first reaches the goal, which is the same as rounding up <code>n = ln((T + D/i) / (B + D/i)) / ln(1 + i)</code> for goal <code>T</code>, starting balance <code>B</code> and deposit <code>D</code>. With no deposit and no growth the goal is never reached; beyond 100 years the calculator stops.</p>
<p><strong>Monthly deposit needed:</strong> <code>D = (T − B(1 + i)^n) × i / ((1 + i)^n − 1)</code>, or <code>(T − B) / n</code> at 0 %. If the starting balance grows to the goal on its own, no deposit is needed.</p>
<p>Assumptions: a constant return, no taxes or fees, the same deposit every month. Amounts are rounded only for display.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Savings goal': '100000', 'Starting balance': '10000', 'Annual return': '5', 'Monthly deposit': '1000' },
  expect: '6 years 2 months',
};
