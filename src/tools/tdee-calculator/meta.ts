import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'tdee-calculator',
  name: 'TDEE Calculator',
  description: 'Daily calorie needs (BMR × activity) with Mifflin–St Jeor, Harris–Benedict or Katch–McArdle.',
  category: 'health',
  keywords: ['tdee', 'bmr', 'calories', 'kcal', 'metabolism', 'diet', 'maintenance', 'cutting', 'bulking'],
  aliases: ['kebutuhan kalori', 'kalori harian', 'calorie calculator', 'basal metabolic rate'],
  icon: 'flame',
  featured: false,
  related: ['bmi-calculator', 'running-pace'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Total daily energy expenditure (TDEE) is your basal metabolic rate (BMR, the energy used at rest) multiplied by an activity factor: <code>TDEE = BMR × factor</code>, with 1.2 sedentary, 1.375 lightly active, 1.55 moderately active, 1.725 very active and 1.9 extra active.</p>
<p>BMR formulas (weight <code>W</code> in kg, height <code>H</code> in cm, age <code>A</code> in years):</p>
<ul>
<li><strong>Mifflin–St Jeor</strong> (1990, the default): <code>10W + 6.25H − 5A + 5</code> for men, <code>− 161</code> instead of <code>+ 5</code> for women.</li>
<li><strong>Harris–Benedict, revised by Roza &amp; Shizgal (1984)</strong>: men <code>88.362 + 13.397W + 4.799H − 5.677A</code>; women <code>447.593 + 9.247W + 3.098H − 4.330A</code>.</li>
<li><strong>Katch–McArdle</strong>: <code>370 + 21.6 × LBM</code>, where lean body mass <code>LBM = W × (1 − body fat %)</code>. Needs your body fat percentage.</li>
</ul>
<p>Goals add or subtract 250 or 500 kcal a day, roughly 0.25 or 0.5 kg (0.5 or 1 lb) a week. Targets below 1,500 kcal (men) or 1,200 kcal (women) are flagged: eating that little should be supervised by a professional. Imperial inputs are converted exactly (1 in = 2.54 cm, 1 lb = 0.45359237 kg).</p>
<p>These are population estimates; real needs vary by 10 % or more. <strong>Informational, not medical advice.</strong></p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Age: '30', Height: '180', Weight: '80' },
  expect: ['1,780', '2,759'],
};
