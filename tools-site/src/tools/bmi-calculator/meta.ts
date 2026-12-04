import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'bmi-calculator',
  name: 'BMI Calculator',
  description: 'Body mass index in metric or imperial units, with the WHO category and a healthy weight range.',
  category: 'health',
  keywords: ['bmi', 'body mass index', 'weight', 'height', 'obesity', 'healthy weight', 'who'],
  aliases: ['indeks massa tubuh', 'imt', 'berat badan ideal', 'kalkulator bmi'],
  icon: 'scale',
  featured: false,
  related: ['tdee-calculator', 'running-pace', 'unit-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Body mass index is weight divided by height squared: <code>BMI = kg / m²</code>. In imperial units the height and weight are first converted exactly (1 in = 2.54 cm, 1 lb = 0.45359237 kg), which is the same as <code>703 × lb / in²</code>.</p>
<p>The category uses the World Health Organization adult classes: under 18.5 underweight (thinness grades below 17 and 16), 18.5–24.9 normal, 25–29.9 pre-obese, and obese class I, II and III from 30, 35 and 40. The healthy weight range is the weight that gives a BMI of 18.5 to 24.9 at your height. BMI Prime is <code>BMI / 25</code>; 1.0 is the top of the normal range.</p>
<p>BMI does not measure body fat directly and does not apply to children and teenagers (they use BMI-for-age percentiles), pregnancy, or very muscular people such as athletes. Some guidelines use lower cut-offs for Asian populations.</p>
<p><strong>Informational, not medical advice.</strong> Talk to a health professional about your weight and health.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Height: '175', Weight: '70' },
  expect: ['22.9', 'Normal range'],
};
