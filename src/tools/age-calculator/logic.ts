import { toDays, weekday, type Ymd } from '../date-difference/dates';
import { addMonths, diffCalendar, type Ymdiff } from '../date-difference/calendar';

export interface Age {
  cal: Ymdiff; totalMonths: number; totalWeeks: number; weekRem: number; totalDays: number; totalHours: number;
  next: Ymd; nextIn: number; nextAge: number; nextWeekday: number; isBirthday: boolean;
}

const zero = { h: 0, mi: 0, s: 0, ms: 0 };

/**
 * Age on `asOf`. Birthdays use month-end clamping: someone born on 29 February has their birthday
 * on 28 February in common years (the same rule as "Jan 31 + 1 month = Feb 28").
 * Hours are calendar days × 24 (DST ignored).
 */
export function age(birth: Ymd, asOf: Ymd): Age | { error: string } {
  if (toDays(asOf) < toDays(birth)) return { error: 'The birth date is after the "as of" date' };
  const cal = diffCalendar({ ...birth, ...zero }, { ...asOf, ...zero });
  const totalDays = toDays(asOf) - toDays(birth);
  const anniversary = (years: number) => addMonths(birth, 12 * years);
  let nextAge = cal.years;
  if (nextAge === 0 || toDays(anniversary(nextAge)) < toDays(asOf)) nextAge++;
  const next = anniversary(nextAge);
  const nextIn = toDays(next) - toDays(asOf);
  return {
    cal, totalMonths: cal.years * 12 + cal.months, totalWeeks: Math.floor(totalDays / 7), weekRem: totalDays % 7,
    totalDays, totalHours: totalDays * 24, next, nextIn, nextAge, nextWeekday: weekday(toDays(next)), isBirthday: nextIn === 0 && nextAge > 0,
  };
}
