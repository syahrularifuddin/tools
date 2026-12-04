import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'inflation-calculator',
  name: 'Inflation Calculator',
  description: 'Future cost of something today, what future money is worth now, and your real return after inflation.',
  category: 'finance',
  keywords: ['inflation', 'purchasing power', 'future cost', 'real return', 'present value', 'cpi'],
  aliases: ['inflasi', 'nilai uang', 'daya beli'],
  icon: 'banknote',
  featured: false,
  related: ['compound-interest', 'roi-calculator', 'savings-goal', 'rule-of-72'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>At a steady inflation rate <code>i</code>, prices grow by the factor <code>(1 + i)^t</code> over <code>t</code> years.</p>
<ul>
<li><strong>Future cost</strong> of something that costs <code>A</code> today: <code>A × (1 + i)^t</code>.</li>
<li><strong>Value today</strong> of an amount <code>F</code> received in <code>t</code> years: <code>F / (1 + i)^t</code>. The share of purchasing power lost is <code>1 − 1 / (1 + i)^t</code>.</li>
<li><strong>Real return</strong> (Fisher equation): <code>(1 + nominal) / (1 + inflation) − 1</code>. The quick approximation <code>nominal − inflation</code> overstates it slightly.</li>
</ul>
<p>Assumptions: one constant inflation rate for the whole period. Real price changes vary by year and by item, so treat the result as an estimate.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Cost today': '100000', 'Inflation rate': '3', Years: '10' },
  expect: '134,392',
};
