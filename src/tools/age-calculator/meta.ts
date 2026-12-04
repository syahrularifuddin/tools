import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'age-calculator',
  name: 'Age Calculator',
  description: 'Exact age in years, months and days, totals in weeks, days and hours, and the next birthday.',
  category: 'time',
  keywords: ['age', 'birthday', 'how old', 'born', 'years old', 'next birthday', 'date of birth'],
  aliases: ['hitung umur', 'kalkulator usia', 'umur', 'how old am i'],
  icon: 'cake',
  featured: false,
  related: ['date-difference', 'countdown', 'add-subtract-days'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Age is the number of whole years and months that fit between the birth date and the "as of" date (today by default), then the remaining days. You turn a year older on the same day and month as your birth.</p>
<p>Born on 29 February? In common years the birthday is counted on <strong>28 February</strong>, the last day of that month (the same month-end rule as "31 January + 1 month = 28 February"). Some laws use 1 March instead.</p>
<p>Totals are counted in calendar days, with leap years included (2000 and 2024 are leap years, 1900 is not). Total hours are days × 24 and ignore daylight-saving changes.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'Date of birth': '1990-05-15', 'As of date': '2024-05-14' },
  expect: ['33 years, 11 months, 29 days', 'In 1 day'],
};
