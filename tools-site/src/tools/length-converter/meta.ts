import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'length-converter',
  name: 'Length Converter',
  description: 'Convert between metres, kilometres, miles, feet, inches and more.',
  category: 'converters',
  keywords: ['distance', 'metre', 'meter', 'feet', 'inch', 'mile', 'km', 'cm'],
  aliases: ['km to miles', 'cm to inches', 'feet to metres'],
  icon: 'ruler',
  engine: 'unit-converter',
  props: { family: 'length' },
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each unit is an exact multiple of a metre: 1 in = 0.0254 m, 1 ft = 0.3048 m, 1 yd = 0.9144 m, 1 mi = 1609.344 m, 1 nautical mile = 1852 m. The value is converted to metres, then to the target unit, and rounded to 15 significant digits.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Value: '10' }, expect: '6.21371192' };
