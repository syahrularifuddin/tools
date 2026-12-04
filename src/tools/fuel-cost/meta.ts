import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'fuel-cost',
  name: 'Fuel Cost Calculator',
  description: 'What a trip costs in fuel, in L/100 km, km/L or MPG, and each passenger’s share.',
  category: 'finance',
  keywords: ['fuel', 'petrol', 'gas', 'gasoline', 'trip', 'mileage', 'mpg', 'road trip', 'car', 'cost'],
  aliases: ['biaya bensin', 'hitung bensin', 'ongkos bensin', 'gas cost calculator', 'petrol cost'],
  icon: 'fuel',
  related: ['split-bill', 'electricity-cost', 'unit-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>fuel (L) = distance (km) × consumption (L/100 km) ÷ 100</code>, and <code>cost = fuel × price per litre</code>. A round trip doubles the distance.</p>
<p>Conversions: 1 mi = 1.609344 km, 1 US gal = 3.785411784 L, 1 UK gal = 4.54609 L, so <code>L/100 km = 100 ÷ km/L = 235.215 ÷ MPG (US) = 282.481 ÷ MPG (UK)</code>.</p>
<p>The cost is rounded to the currency's smallest unit and split so the shares add up exactly. Assumptions: steady consumption over the whole trip, no tolls or parking.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Distance: '150', 'Fuel efficiency': '7', 'Fuel price': '10000', 'Split between': '3' },
  expect: ['105,000', '35,000'],
};
