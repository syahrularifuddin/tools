import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'revenue-calculator',
  name: 'Revenue Growth Calculator',
  description: 'Project revenue forward at a steady monthly, quarterly or yearly growth rate, with a table and chart.',
  category: 'business',
  keywords: ['revenue', 'growth', 'projection', 'forecast', 'mrr', 'sales growth', 'compound growth'],
  aliases: ['revenue calculator', 'proyeksi pendapatan', 'pertumbuhan omzet', 'omzet'],
  icon: 'trending-up',
  related: ['cagr-calculator', 'break-even-calculator', 'profit-margin'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Revenue in period <em>n</em> is <code>first × (1 + g)^(n − 1)</code>, where <code>g</code> is the growth per period. Each period is rounded to the currency's smallest unit and the total is the sum of those rounded periods, so the table adds up.</p>
<p>Growth per year compounds the period rate: <code>(1 + g)^12 − 1</code> for months, <code>(1 + g)^4 − 1</code> for quarters. A constant rate is a simplifying assumption; real revenue rarely grows that smoothly.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Number of periods': '3' },
  expect: ['58,320,000', '162,320,000'],
};
