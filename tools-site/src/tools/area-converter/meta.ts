import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'area-converter',
  name: 'Area Converter',
  description: 'Convert square metres, square feet, acres, hectares and other area units.',
  category: 'converters',
  keywords: ['area', 'square metre', 'square feet', 'acre', 'hectare', 'm2', 'ft2', 'sq ft'],
  aliases: ['sq ft to m2', 'm2 to sq ft', 'acres to hectares', 'konversi luas', 'meter persegi'],
  icon: 'land-plot',
  engine: 'unit-converter',
  props: { family: 'area' },
  related: ['unit-converter', 'length-converter', 'volume-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each unit is an exact multiple of one square metre, built from the length definitions squared. The value is converted to m², then to the target unit, and rounded to 15 significant digits.</p>
<ul>
<li>1 in² = 0.0254² m² = 6.4516 cm²; 1 ft² = 0.3048² m² = 0.09290304 m²; 1 yd² = 0.9144² m²</li>
<li>1 acre = 4046.8564224 m² (43,560 ft²); 1 mi² = 1609.344² m²</li>
<li>1 hectare = 10,000 m²; 1 km² = 100 ha</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Value: '10' }, expect: '107.639104167 ft²' };
