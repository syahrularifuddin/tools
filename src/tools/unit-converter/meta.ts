import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'unit-converter',
  name: 'Unit Converter',
  description: 'Convert length, weight, temperature, speed, area, volume, data, time, pressure and energy.',
  category: 'converters',
  keywords: ['convert', 'units', 'metric', 'imperial', 'measurement'],
  aliases: ['konversi satuan', 'all-in-one converter'],
  icon: 'arrow-left-right',
  featured: true,
  related: ['length-converter', 'temperature-converter', 'weight-converter', 'bytes-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every unit in a family is stored as an exact factor to one base unit (metre, kilogram, cubic metre, byte, second, pascal, joule). A value is converted to the base and then to the target, and the result is rounded to 15 significant digits to remove binary noise.</p>
<p>Temperature is not a simple factor, so it uses formulas: <code>°F = °C × 9/5 + 32</code>, <code>K = °C + 273.15</code>, <code>°R = K × 9/5</code>.</p>
<p>Definitions used: 1 in = 2.54 cm, 1 lb = 0.45359237 kg, 1 US gal = 3.785411784 L, 1 UK gal = 4.54609 L, 1 kcal = 4184 J, 1 year = 365.2425 days.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Value: '5' }, expect: '3.10685596' };
