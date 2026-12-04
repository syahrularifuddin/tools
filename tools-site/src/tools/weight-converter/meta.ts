import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'weight-converter',
  name: 'Weight Converter',
  description: 'Convert kilograms, pounds, ounces, stones, grams, tonnes and carats.',
  category: 'converters',
  keywords: ['weight', 'mass', 'kilogram', 'pound', 'ounce', 'stone', 'gram', 'ton', 'kg', 'lb'],
  aliases: ['kg to lbs', 'lbs to kg', 'pounds to kilograms', 'grams to ounces', 'konversi berat'],
  icon: 'weight',
  engine: 'unit-converter',
  props: { family: 'mass' },
  related: ['unit-converter', 'length-converter', 'volume-converter', 'temperature-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each unit is an exact multiple of a kilogram. The value is converted to kilograms, then to the target unit, and rounded to 15 significant digits.</p>
<ul>
<li>1 lb = 0.45359237 kg (international pound, exact)</li>
<li>1 oz = 1/16 lb = 28.349523125 g</li>
<li>1 stone = 14 lb; 1 US (short) ton = 2000 lb; 1 UK (long) ton = 2240 lb</li>
<li>1 tonne = 1000 kg; 1 carat = 200 mg</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Value: '10' }, expect: '22.0462262185 lb' };
