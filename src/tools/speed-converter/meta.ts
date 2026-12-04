import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'speed-converter',
  name: 'Speed Converter',
  description: 'Convert km/h, mph, metres per second, feet per second and knots.',
  category: 'converters',
  keywords: ['speed', 'velocity', 'kmh', 'mph', 'knots', 'm/s', 'ft/s'],
  aliases: ['km/h to mph', 'mph to km/h', 'knots to km/h', 'konversi kecepatan'],
  icon: 'gauge',
  engine: 'unit-converter',
  props: { family: 'speed' },
  related: ['unit-converter', 'length-converter', 'temperature-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each unit is an exact multiple of one metre per second. The value is converted to m/s, then to the target unit, and rounded to 15 significant digits.</p>
<ul>
<li>1 km/h = 1000 m / 3600 s = 1/3.6 m/s</li>
<li>1 mph = 1609.344 m / 3600 s = 0.44704 m/s</li>
<li>1 ft/s = 0.3048 m/s</li>
<li>1 knot = 1 nautical mile per hour = 1852 m / 3600 s</li>
</ul>`;

export const e2e: ToolExtras['e2e'] = { fill: { Value: '100' }, expect: '62.1371192237 mph' };
