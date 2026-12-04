import { describe, expect, it } from 'vitest';
import { activities, harris, katch, mifflin, targets, validate, type Input } from './logic';

const man: Input = { sex: 'male', age: 30, cm: 180, kg: 80, bodyFat: NaN };
const woman: Input = { sex: 'female', age: 25, cm: 165, kg: 60, bodyFat: NaN };

describe('BMR and TDEE', () => {
  it('Mifflin–St Jeor: male 80 kg, 180 cm, 30 y = 1780 kcal', () => {
    expect(mifflin(man)).toBe(1780);
    // female 60 kg, 165 cm, 25 y: 600 + 1031.25 − 125 − 161
    expect(mifflin(woman)).toBeCloseTo(1345.25, 9);
  });

  it('Harris–Benedict revised (Roza & Shizgal 1984)', () => {
    // 88.362 + 13.397×80 + 4.799×180 − 5.677×30
    expect(harris(man)).toBeCloseTo(1853.632, 3);
    // 447.593 + 9.247×60 + 3.098×165 − 4.330×25
    expect(harris(woman)).toBeCloseTo(1405.333, 3);
  });

  it('Katch–McArdle: 80 kg at 20 % fat → 370 + 21.6 × 64 = 1752.4', () => {
    expect(katch({ ...man, bodyFat: 20 })).toBeCloseTo(1752.4, 9);
  });

  it('activity factors', () => {
    expect(activities.map((a) => a.factor)).toEqual([1.2, 1.375, 1.55, 1.725, 1.9]);
    expect(mifflin(man) * 1.55).toBeCloseTo(2759, 9);
  });

  it('targets flag intakes below the floor', () => {
    const t = targets(1600, 'male');
    expect(t.map((x) => x.kcal)).toEqual([1100, 1350, 1600, 1850, 2100]);
    expect(t.map((x) => x.low)).toEqual([true, true, false, false, false]);
    expect(targets(1600, 'female').map((x) => x.low)).toEqual([true, false, false, false, false]);
  });

  it('validates', () => {
    expect(validate(man, 'mifflin')).toBeNull();
    expect(validate({ ...man, age: NaN }, 'mifflin')).toMatch(/numbers/);
    expect(validate({ ...man, age: 10 }, 'mifflin')).toMatch(/ages/);
    expect(validate({ ...man, cm: 20 }, 'mifflin')).toMatch(/Height/);
    expect(validate({ ...man, kg: 500 }, 'mifflin')).toMatch(/Weight/);
    expect(validate(man, 'katch')).toMatch(/body fat/);
    expect(validate({ ...man, bodyFat: 90 }, 'mifflin')).toMatch(/Body fat/);
    expect(validate({ ...man, bodyFat: 15 }, 'katch')).toBeNull();
  });
});
