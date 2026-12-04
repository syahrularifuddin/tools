import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'salary-converter',
  name: 'Salary Converter',
  description: 'Convert pay between hourly, daily, weekly, monthly and yearly with your own working hours.',
  category: 'finance',
  keywords: ['salary', 'wage', 'hourly', 'annual', 'monthly', 'pay', 'income', 'per hour'],
  aliases: ['gaji', 'konversi gaji', 'gaji per jam', 'hourly to salary', 'wage calculator'],
  icon: 'banknote',
  related: ['freelance-rate', 'compound-interest'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Everything goes through paid hours: a day is <code>hours/day</code>, a week <code>hours/day × days/week</code>, a year <code>week × paid weeks</code>, and a month a twelfth of the year. So with 8 hours, 5 days and 52 weeks a year is 2,080 hours and a month 173.33 hours.</p>
<p>Assumptions: gross pay before tax, the same hours every week, no overtime or bonuses. Paid holidays and leave count as paid weeks; take unpaid weeks off the 52.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Monthly: '10000000' },
  expect: '120,000,000',
};
