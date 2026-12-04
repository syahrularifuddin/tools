import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'ctr-calculator',
  name: 'CTR Calculator',
  description: 'Click-through rate from clicks and impressions, or the clicks to expect at a given CTR.',
  category: 'business',
  keywords: ['ctr', 'click-through rate', 'click through rate', 'clicks', 'impressions', 'email', 'ads'],
  aliases: ['rasio klik', 'hitung ctr'],
  icon: 'percent',
  engine: 'roas-calculator',
  props: { metric: 'ctr' },
  related: ['roas-calculator', 'cpc-calculator', 'cpm-calculator', 'ctr-calculator', 'conversion-rate'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>CTR = clicks ÷ impressions × 100%</code>. Clicks can't exceed impressions, so the rate is between 0 and 100%.</p>
<p>Switch "Work out" to solve for any one of the three values from the other two. A zero divisor has no answer, so the tool asks for a value above zero instead of showing infinity.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Clicks': '2000' },
  expect: '4%',
};
