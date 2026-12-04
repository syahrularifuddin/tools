export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;

/** Height and weight fields as typed, in both systems. */
export interface Body { units: 'metric' | 'imperial'; cm: number; kg: number; ft: number; inch: number; lb: number }

/** Metric values from whichever system is active. */
export function toMetric(b: Body): { cm: number; kg: number } {
  return b.units === 'metric' ? { cm: b.cm, kg: b.kg } : { cm: (b.ft * 12 + b.inch) * CM_PER_IN, kg: b.lb * KG_PER_LB };
}

/** Imperial fields for a metric height/weight: whole feet, inches and pounds to 0.1. */
export function toImperial(cm: number, kg: number): { ft: number; inch: number; lb: number } {
  let ft = Math.floor(cm / CM_PER_IN / 12);
  let inch = Math.round((cm / CM_PER_IN - ft * 12) * 10) / 10;
  if (inch >= 12) { ft += 1; inch -= 12; }
  return { ft, inch, lb: Math.round((kg / KG_PER_LB) * 10) / 10 };
}

/**
 * Field values (as input strings) for switching units: converts the current height and weight
 * so the numbers carry over. Returns {} when the current values are not valid numbers.
 */
export function switchUnits(b: Body, to: Body['units'], format: (n: number) => string): Record<string, string> {
  const m = toMetric(b);
  if (to === b.units || validateBody(m.cm, m.kg)) return {};
  if (to === 'metric') return { cm: format(Math.round(m.cm * 10) / 10), kg: format(Math.round(m.kg * 10) / 10) };
  const i = toImperial(m.cm, m.kg);
  return { ft: format(i.ft), inch: format(i.inch), lb: format(i.lb) };
}

export function validateBody(cm: number, kg: number): string | null {
  if (!Number.isFinite(cm) || !Number.isFinite(kg)) return 'Enter your height and weight as numbers.';
  if (cm < 50 || cm > 275) return 'Height must be between 50 and 275 cm (1 ft 8 in to 9 ft).';
  if (kg < 10 || kg > 650) return 'Weight must be between 10 and 650 kg (22 to 1,433 lb).';
  return null;
}

export const bmi = (kg: number, cm: number) => kg / (cm / 100) ** 2;

/** WHO adult classes; `below` is the exclusive upper bound. */
export const whoClasses = [
  { below: 16, label: 'Severe thinness', group: 'Underweight' },
  { below: 17, label: 'Moderate thinness', group: 'Underweight' },
  { below: 18.5, label: 'Mild thinness', group: 'Underweight' },
  { below: 25, label: 'Normal range', group: 'Healthy weight' },
  { below: 30, label: 'Pre-obese', group: 'Overweight' },
  { below: 35, label: 'Obese class I', group: 'Obesity' },
  { below: 40, label: 'Obese class II', group: 'Obesity' },
  { below: Infinity, label: 'Obese class III', group: 'Obesity' },
] as const;

/** Index into whoClasses. Uses the BMI rounded to 1 decimal, as displayed, so 24.96 → 25.0 → pre-obese. */
export function classify(b: number): number {
  const r = Math.round(b * 10) / 10;
  return whoClasses.findIndex((c) => r < c.below);
}

/** Weights (kg) for BMI 18.5 and 24.9 at this height. */
export const healthyRange = (cm: number): [number, number] => [18.5 * (cm / 100) ** 2, 24.9 * (cm / 100) ** 2];

/** BMI Prime: BMI ÷ 25, the upper limit of the normal range. */
export const prime = (b: number) => b / 25;
