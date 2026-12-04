// The hourly and day rate a freelancer needs to reach a take-home income.
export interface Input {
  /** Desired yearly income after tax and costs. */
  income: number;
  /** Yearly business costs: software, equipment, insurance, workspace… */
  costs: number;
  /** Tax on profit, as a fraction. */
  tax: number;
  hoursPerWeek: number;
  weeksOff: number;
  /** Share of working time that can't be billed (admin, sales, learning), as a fraction. */
  nonBillable: number;
  hoursPerDay: number;
}

export interface Result {
  /** Revenue needed before tax and costs. */
  revenue: number;
  taxAmount: number;
  workingWeeks: number;
  billablePerWeek: number;
  billablePerYear: number;
  hourly: number;
  daily: number;
}

export function validate(i: Input): string | null {
  if (!Object.values(i).every(Number.isFinite)) return 'Fill in every field with a number.';
  if (i.income < 0 || i.costs < 0) return 'Income and costs cannot be negative.';
  if (i.tax < 0 || i.tax >= 1) return 'Tax must be from 0 to under 100 %.';
  if (i.nonBillable < 0 || i.nonBillable >= 1) return 'Non-billable time must be from 0 to under 100 %.';
  if (i.hoursPerWeek <= 0 || i.hoursPerWeek > 168) return 'Hours per week must be between 0 and 168.';
  if (i.weeksOff < 0 || i.weeksOff >= 52) return 'Weeks off must be from 0 to under 52.';
  if (i.hoursPerDay <= 0 || i.hoursPerDay > 24) return 'Hours in a day must be between 0 and 24.';
  return null;
}

export function freelanceRate(i: Input): Result {
  const beforeTax = i.income / (1 - i.tax);
  const revenue = beforeTax + i.costs;
  const workingWeeks = 52 - i.weeksOff;
  const billablePerWeek = i.hoursPerWeek * (1 - i.nonBillable);
  const billablePerYear = billablePerWeek * workingWeeks;
  const hourly = revenue / billablePerYear;
  return { revenue, taxAmount: beforeTax - i.income, workingWeeks, billablePerWeek, billablePerYear, hourly, daily: hourly * i.hoursPerDay };
}
