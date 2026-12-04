export type Sex = 'male' | 'female';
export type Formula = 'mifflin' | 'harris' | 'katch';

export interface Input { sex: Sex; age: number; cm: number; kg: number; /** % or NaN when not given */ bodyFat: number }

export const formulas: Record<Formula, string> = {
  mifflin: 'Mifflin–St Jeor',
  harris: 'Harris–Benedict (revised)',
  katch: 'Katch–McArdle',
};

export const activities = [
  { id: 'sedentary', factor: 1.2, label: 'Sedentary', hint: 'little or no exercise' },
  { id: 'light', factor: 1.375, label: 'Lightly active', hint: 'light exercise 1–3 days a week' },
  { id: 'moderate', factor: 1.55, label: 'Moderately active', hint: 'moderate exercise 3–5 days a week' },
  { id: 'very', factor: 1.725, label: 'Very active', hint: 'hard exercise 6–7 days a week' },
  { id: 'extra', factor: 1.9, label: 'Extra active', hint: 'very hard exercise or a physical job' },
] as const;

/** Mifflin–St Jeor (1990). */
export const mifflin = ({ sex, kg, cm, age }: Input) => 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);

/** Harris–Benedict as revised by Roza & Shizgal (1984). */
export const harris = ({ sex, kg, cm, age }: Input) =>
  sex === 'male' ? 88.362 + 13.397 * kg + 4.799 * cm - 5.677 * age : 447.593 + 9.247 * kg + 3.098 * cm - 4.33 * age;

/** Katch–McArdle: 370 + 21.6 × lean body mass (kg). */
export const katch = ({ kg, bodyFat }: Input) => 370 + 21.6 * kg * (1 - bodyFat / 100);

export const bmrBy: Record<Formula, (i: Input) => number> = { mifflin, harris, katch };

export function validate(i: Input, formula: Formula): string | null {
  if (![i.age, i.cm, i.kg].every(Number.isFinite)) return 'Enter age, height and weight as numbers.';
  if (i.age < 15 || i.age > 100) return 'These formulas are for ages 15 to 100.';
  if (i.cm < 100 || i.cm > 250) return 'Height must be between 100 and 250 cm (3 ft 3 in to 8 ft 2 in).';
  if (i.kg < 30 || i.kg > 300) return 'Weight must be between 30 and 300 kg (66 to 661 lb).';
  if (Number.isFinite(i.bodyFat) && (i.bodyFat < 3 || i.bodyFat > 70)) return 'Body fat must be between 3 and 70 %.';
  if (formula === 'katch' && !Number.isFinite(i.bodyFat)) return 'Katch–McArdle needs your body fat percentage.';
  return null;
}

/** Commonly cited lowest daily intake without medical supervision. */
export const floorFor = (sex: Sex) => (sex === 'male' ? 1500 : 1200);

export const goals = [
  { delta: -500, label: 'Lose about 0.5 kg (1 lb) a week' },
  { delta: -250, label: 'Lose about 0.25 kg (0.5 lb) a week' },
  { delta: 0, label: 'Maintain weight' },
  { delta: 250, label: 'Gain about 0.25 kg (0.5 lb) a week' },
  { delta: 500, label: 'Gain about 0.5 kg (1 lb) a week' },
] as const;

export function targets(tdee: number, sex: Sex) {
  const floor = floorFor(sex);
  return goals.map((g) => ({ ...g, kcal: tdee + g.delta, low: tdee + g.delta < floor }));
}
