import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'cagr-calculator',
  name: 'CAGR Calculator',
  description: 'Compound annual growth rate between a starting and an ending value, plus total growth.',
  category: 'finance',
  keywords: ['cagr', 'growth rate', 'compound annual growth', 'annualized', 'investment', 'return'],
  aliases: ['compound annual growth rate', 'pertumbuhan tahunan majemuk'],
  icon: 'chart-line',
  featured: false,
  related: ['roi-calculator', 'compound-interest', 'rule-of-72', 'sip-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>CAGR is the steady yearly rate that would turn the starting value into the ending value: <code>CAGR = (end / start)^(1 / years) − 1</code>. Total growth is <code>end / start − 1</code>.</p>
<p>It smooths out the path: a value that rose 50 % then fell 20 % has the same CAGR as one that grew evenly, about 9.5 % a year over two years.</p>
<p>CAGR needs a starting value above zero. From zero or a negative base, growth as a rate is undefined, so compare the absolute change instead. An ending value of zero gives −100 %. Years can be fractional (e.g. 2.5).</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Starting value': '10000', 'Ending value': '20000', Years: '5' },
  expect: '14.87%',
};
