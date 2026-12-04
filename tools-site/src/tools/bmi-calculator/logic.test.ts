import { describe, expect, it } from 'vitest';
import { bmi, classify, healthyRange, prime, toImperial, toMetric, validateBody, whoClasses } from './logic';

describe('BMI', () => {
  it('70 kg at 1.75 m is 22.9 (normal)', () => {
    const b = bmi(70, 175);
    expect(b).toBeCloseTo(22.857, 3);
    expect(b.toFixed(1)).toBe('22.9');
    expect(whoClasses[classify(b)].label).toBe('Normal range');
    expect(prime(b)).toBeCloseTo(0.914, 3);
  });

  it('classifies WHO boundaries on the displayed value', () => {
    const label = (b: number) => whoClasses[classify(b)].label;
    expect(label(15.9)).toBe('Severe thinness');
    expect(label(16)).toBe('Moderate thinness');
    expect(label(18.44)).toBe('Mild thinness');
    expect(label(18.46)).toBe('Normal range'); // shows 18.5
    expect(label(24.94)).toBe('Normal range');
    expect(label(24.96)).toBe('Pre-obese'); // shows 25.0
    expect(label(30)).toBe('Obese class I');
    expect(label(39.9)).toBe('Obese class II');
    expect(label(60)).toBe('Obese class III');
  });

  it('healthy range at 1.75 m is 56.7–76.3 kg', () => {
    const [lo, hi] = healthyRange(175);
    expect(lo).toBeCloseTo(56.66, 2);
    expect(hi).toBeCloseTo(76.26, 2);
  });

  it('converts imperial: 5 ft 9 in, 154 lb ≈ 175.3 cm, 69.9 kg, BMI 22.7', () => {
    const m = toMetric({ units: 'imperial', cm: 0, kg: 0, ft: 5, inch: 9, lb: 154 });
    expect(m.cm).toBeCloseTo(175.26, 2);
    expect(m.kg).toBeCloseTo(69.853, 3);
    expect(bmi(m.kg, m.cm).toFixed(1)).toBe('22.7');
    // CDC example: 150 lb, 5'5" → 25.0
    const c = toMetric({ units: 'imperial', cm: 0, kg: 0, ft: 5, inch: 5, lb: 150 });
    expect(bmi(c.kg, c.cm).toFixed(1)).toBe('25.0');
  });

  it('round-trips metric to imperial fields', () => {
    expect(toImperial(175, 70)).toEqual({ ft: 5, inch: 8.9, lb: 154.3 });
    expect(toImperial(182.8, 80).ft).toBe(6); // 71.97 in → 6 ft 0 in, not 5 ft 12 in
    expect(toImperial(182.8, 80).inch).toBe(0);
  });

  it('validates', () => {
    expect(validateBody(175, 70)).toBeNull();
    expect(validateBody(NaN, 70)).toMatch(/numbers/);
    expect(validateBody(20, 70)).toMatch(/Height/);
    expect(validateBody(175, 0)).toMatch(/Weight/);
  });
});
