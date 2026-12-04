import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'world-clock',
  name: 'World Clock',
  description: 'Live clocks for the cities you choose, with offsets, day or night and the gap to your time.',
  category: 'time',
  keywords: ['world clock', 'time zones', 'current time', 'clock', 'cities', 'utc', 'local time'],
  aliases: ['jam dunia', 'waktu dunia', 'time in'],
  icon: 'earth',
  featured: false,
  related: ['time-zone-converter', 'unix-timestamp', 'countdown'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each clock reads your device time and shows it in that zone using your browser's time-zone database, so daylight-saving time is applied automatically on the right dates. The difference to you is the zone's current UTC offset minus yours; it changes when either side starts or ends daylight saving.</p>
<p>"Day" means 06:00 to 17:59 local time there, "Night" the rest. A day badge shows when the date there is not the same as yours.</p>
<p>Add, remove and reorder clocks freely. The list is a tool input: turn on "Remember my inputs" to keep it on this device, or "Copy link with values" to share it.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['Tokyo', '2 h ahead', '7 h behind'] };
