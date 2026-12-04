import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'tip-calculator',
  name: 'Tip Calculator',
  description: 'Tip amount, total and what each person pays, split exactly or rounded up.',
  category: 'finance',
  keywords: ['tip', 'gratuity', 'restaurant', 'bill', 'split', 'per person'],
  aliases: ['tips', 'uang tip', 'gratuity calculator'],
  icon: 'hand-coins',
  related: ['split-bill', 'vat-calculator', 'discount-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>tip = bill × tip %</code> and <code>total = bill + tip</code>, worked in the currency's smallest unit and rounded half up.</p>
<p>The total is then split so the shares add up exactly: everyone gets <code>total ÷ people</code> rounded down, and the leftover units go one each to the first people. Rounding up gives everyone the same amount, the next multiple of your step above the largest share; the extra collected counts as tip.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Bill amount': '300000', Tip: '10', People: '4' },
  expect: '82,500',
};
