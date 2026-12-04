import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'temperature-converter',
  name: 'Temperature Converter',
  description: 'Convert Celsius, Fahrenheit, Kelvin and Rankine, with a check for absolute zero.',
  category: 'converters',
  keywords: ['temperature', 'celsius', 'fahrenheit', 'kelvin', 'rankine', 'degrees'],
  aliases: ['celsius to fahrenheit', 'fahrenheit to celsius', 'c to f', 'f to c', 'konversi suhu'],
  icon: 'thermometer',
  engine: 'unit-converter',
  props: { family: 'temperature' },
  related: ['unit-converter', 'weight-converter', 'length-converter', 'speed-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Temperature scales have different zero points, so they use formulas instead of a single factor. Every value goes through Celsius:</p>
<ul>
<li><code>°F = °C × 9/5 + 32</code> and <code>°C = (°F − 32) × 5/9</code></li>
<li><code>K = °C + 273.15</code></li>
<li><code>°R = K × 9/5</code> (Rankine is Fahrenheit-sized degrees from absolute zero)</li>
</ul>
<p>Values below absolute zero (−273.15 °C, −459.67 °F, 0 K) are rejected. Results are rounded to 15 significant digits.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Value: '37' }, expect: '98.6 °F' };
