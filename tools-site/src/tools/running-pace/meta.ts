import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'running-pace',
  name: 'Running Pace Calculator',
  description: 'Pace, time or distance from the other two, with speed, splits and race-time predictions.',
  category: 'health',
  keywords: ['running', 'pace', 'run', 'marathon', 'half marathon', '5k', '10k', 'speed', 'splits', 'race time', 'riegel'],
  aliases: ['kalkulator lari', 'pace lari', 'race predictor', 'marathon pace'],
  icon: 'footprints',
  featured: false,
  related: ['tdee-calculator', 'bmi-calculator', 'unit-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Pace is time divided by distance, so any two give the third: <code>pace = time / distance</code>, <code>time = pace × distance</code>, <code>distance = time / pace</code>. Speed is <code>distance / time</code>. Miles are converted exactly (1 mi = 1.609344 km); a half marathon is 21.0975 km and a marathon 42.195 km.</p>
<p>Race predictions use <strong>Riegel's formula</strong> (Peter Riegel, 1977): <code>T2 = T1 × (D2 / D1)^1.06</code>, where <code>T1</code> is your time over distance <code>D1</code>. It assumes you train properly for the longer distance; it tends to be optimistic for the marathon and is not meant for efforts under about 3.5 minutes. Times are rounded to the nearest second.</p>
<p>Splits assume an even pace. Type times as <code>h:mm:ss</code> or <code>m:ss</code>; a single number means minutes. Informational only.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Distance: '10', Time: '40:00' }, // 10 km keeps the 10K chip state unchanged (no colour transition under axe)
  expect: ['4:00 /km', '19:11'], // Riegel 5K: 2400 × 0.5^1.06 = 1151.1 s
};
