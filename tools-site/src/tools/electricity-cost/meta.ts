import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'electricity-cost',
  name: 'Electricity Cost Calculator',
  description: 'kWh and cost per day, month and year for one appliance or a whole list.',
  category: 'finance',
  keywords: ['electricity', 'power', 'energy', 'kwh', 'watt', 'appliance', 'bill', 'running cost'],
  aliases: ['biaya listrik', 'hitung listrik', 'tagihan pln', 'tarif listrik', 'energy cost calculator'],
  icon: 'zap',
  related: ['fuel-cost', 'unit-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>kWh per day = power (W) × hours per day × quantity ÷ 1000</code>; a month is that × days per month and a year is 12 months. Cost = kWh × price per kWh.</p>
<p>Assumptions: the device draws its rated power the whole time it's on (real use is often lower for fridges, air conditioners and anything with a thermostat), and a flat price per kWh with no fixed charges, block tariffs or tax. In Indonesia the PLN household tariff for 1,300 VA and above is Rp 1,444.70 per kWh.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Power: '1000', 'Hours per day': '5', 'Price per kWh': '1000', 'Days per month': '30' },
  expect: ['150,000', '150 kWh'],
};
