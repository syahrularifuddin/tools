import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'percentage-change',
  name: 'Percentage Change Calculator',
  description: 'Percentage increase or decrease from an old value to a new one, or the original before a change.',
  category: 'math',
  keywords: ['percent change', 'percentage increase', 'percentage decrease', 'growth', 'reverse percentage', 'original price'],
  aliases: ['kenaikan persen', 'penurunan persen', 'persentase perubahan'],
  icon: 'trending-up',
  related: ['percentage-calculator', 'discount-calculator', 'cagr-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>Change:</strong> <code>% change = (new − old) ÷ |old| × 100</code>. A positive result is an increase, a negative one a decrease. The absolute change is simply <code>new − old</code>. There is no percentage change from 0.</p>
<p><strong>Original value:</strong> if a value ended at <code>F</code> after a change of <code>p</code>%, it started at <code>F ÷ (1 + p/100)</code>. For example, a price of 115 after a 15% rise was 100, not 97.75 (taking 15% off 115 is a common mistake).</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Old value': '80', 'New value': '100' }, expect: '+25%' };
