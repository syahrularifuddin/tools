import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'volume-converter',
  name: 'Volume Converter',
  description: 'Convert litres, millilitres, US and UK gallons, cups, fluid ounces and cubic units.',
  category: 'converters',
  keywords: ['volume', 'litre', 'liter', 'gallon', 'cup', 'fluid ounce', 'ml', 'pint', 'quart', 'teaspoon', 'tablespoon'],
  aliases: ['liters to gallons', 'gallons to liters', 'ml to oz', 'cups to ml', 'konversi volume'],
  icon: 'beaker',
  engine: 'unit-converter',
  props: { family: 'volume' },
  related: ['unit-converter', 'weight-converter', 'area-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each unit is an exact multiple of one cubic metre. The value is converted to m³, then to the target unit, and rounded to 15 significant digits. US and UK (imperial) measures differ, so both are listed separately.</p>
<ul>
<li>1 L = 1 dm³ = 0.001 m³; 1 mL = 1 cm³</li>
<li>1 US gallon = 231 in³ = 3.785411784 L; 1 US cup = 1/16 gal; 1 US fl oz = 1/128 gal; 1 tbsp = 1/2 fl oz; 1 tsp = 1/3 tbsp</li>
<li>1 UK gallon = 4.54609 L; 1 UK pint = 1/8 gal; 1 UK fl oz = 1/160 gal</li>
<li>1 in³ = 2.54³ cm³; 1 ft³ = 0.3048³ m³</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Value: '10' }, expect: '2.64172052358 gal' };
