// Convert pay between periods through paid hours.
export type Period = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export const periods: Period[] = ['hourly', 'daily', 'weekly', 'monthly', 'yearly'];

export interface Basis { hoursPerDay: number; daysPerWeek: number; /** Paid weeks a year (52 when holidays are paid). */ weeksPerYear: number }

export function validateBasis(b: Basis): string | null {
  if (![b.hoursPerDay, b.daysPerWeek, b.weeksPerYear].every(Number.isFinite)) return 'Fill in hours, days and weeks with numbers.';
  if (b.hoursPerDay <= 0 || b.hoursPerDay > 24) return 'Hours per day must be between 0 and 24.';
  if (b.daysPerWeek <= 0 || b.daysPerWeek > 7) return 'Days per week must be between 0 and 7.';
  if (b.weeksPerYear <= 0 || b.weeksPerYear > 53) return 'Weeks per year must be between 0 and 53.';
  return null;
}

/** Paid hours in one of each period. A month is a twelfth of the year. */
export function hoursIn(b: Basis): Record<Period, number> {
  const week = b.hoursPerDay * b.daysPerWeek;
  const year = week * b.weeksPerYear;
  return { hourly: 1, daily: b.hoursPerDay, weekly: week, monthly: year / 12, yearly: year };
}

export function convertAll(amount: number, from: Period, b: Basis): Record<Period, number> {
  const h = hoursIn(b);
  const perHour = amount / h[from];
  return Object.fromEntries(periods.map((p) => [p, from === p ? amount : perHour * h[p]])) as Record<Period, number>;
}
