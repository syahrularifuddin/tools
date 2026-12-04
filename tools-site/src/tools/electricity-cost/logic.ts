// Energy use and cost of electrical devices.
export interface Device { watts: number; hoursPerDay: number; qty: number }
export interface Input { devices: Device[]; /** Price per kWh. */ price: number; daysPerMonth: number }

export interface Period { kwh: number; cost: number }
export interface Result {
  perDevice: (Period & { share: number })[];
  day: Period;
  month: Period;
  year: Period;
}

export function deviceError(d: Device): string {
  if (![d.watts, d.hoursPerDay, d.qty].every(Number.isFinite)) return 'Enter power, hours and quantity.';
  if (d.watts < 0 || d.qty < 0) return 'Power and quantity cannot be negative.';
  if (d.watts > 1e9) return 'That power is too high.';
  if (d.hoursPerDay < 0 || d.hoursPerDay > 24) return 'Hours per day must be between 0 and 24.';
  if (d.qty > 1e6 || !Number.isInteger(d.qty)) return 'Quantity must be a whole number.';
  return '';
}

export function validate(i: Input): string | null {
  if (!i.devices.length) return 'Add a device.';
  for (const [k, d] of i.devices.entries()) {
    const e = deviceError(d);
    if (e) return i.devices.length > 1 ? `Device ${k + 1}: ${e}` : e;
  }
  if (!Number.isFinite(i.price) || i.price < 0) return 'Enter a price per kWh of zero or more.';
  if (i.price > 1e9) return 'That price per kWh is too high.';
  if (!Number.isFinite(i.daysPerMonth) || i.daysPerMonth < 0 || i.daysPerMonth > 31) return 'Days per month must be between 0 and 31.';
  return null;
}

/** kWh/day = W × hours × qty ÷ 1000. A month is `daysPerMonth` days; a year is 12 such months. */
export function electricity(i: Input): Result {
  const kwhDay = i.devices.map((d) => (d.watts * d.hoursPerDay * d.qty) / 1000);
  const total = kwhDay.reduce((a, b) => a + b, 0);
  const p = (kwh: number): Period => ({ kwh, cost: kwh * i.price });
  return {
    perDevice: kwhDay.map((k) => ({ ...p(k * i.daysPerMonth), share: total ? k / total : 0 })),
    day: p(total),
    month: p(total * i.daysPerMonth),
    year: p(total * i.daysPerMonth * 12),
  };
}
