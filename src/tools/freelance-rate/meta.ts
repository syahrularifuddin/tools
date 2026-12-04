import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'freelance-rate',
  name: 'Freelance Rate Calculator',
  description: 'The hourly and day rate you need to charge to reach a take-home income after costs and tax.',
  category: 'finance',
  keywords: ['freelance', 'hourly rate', 'day rate', 'contractor', 'consultant', 'billable hours', 'pricing'],
  aliases: ['tarif freelance', 'rate freelancer', 'harga jasa per jam', 'contractor rate calculator'],
  icon: 'briefcase',
  related: ['salary-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><code>revenue = income ÷ (1 − tax rate) + costs</code>: the income you want is what's left after tax on your profit, and costs come on top.</p>
<p><code>billable hours = hours per week × (1 − non-billable share) × (52 − weeks off)</code>, and <code>hourly rate = revenue ÷ billable hours</code>. The day rate is the hourly rate × the hours in a billing day.</p>
<p>Assumptions: a flat average tax rate on profit, steady work all year with no gaps between clients beyond the weeks off, and costs that don't depend on how much you work.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: {
    'Desired yearly income (take-home)': '100000000', 'Business costs per year': '0', 'Income tax': '0',
    'Hours worked per week': '40', 'Weeks off per year': '2', 'Non-billable time': '0',
  },
  expect: ['50,000', '400,000'],
};
