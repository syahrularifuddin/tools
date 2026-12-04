import { describe, expect, it } from 'vitest';
import { isPrime, factorise, nextPrime, prevPrime, parseInput, analyse } from './logic';

describe('primality', () => {
  it('small numbers', () => {
    const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
    for (let n = 0; n < 50; n++) expect(isPrime(BigInt(n))).toBe(primes.includes(n));
  });
  it('known primes and pseudoprimes', () => {
    expect(isPrime(1000000007n)).toBe(true);
    expect(isPrime(2n ** 61n - 1n)).toBe(true); // Mersenne
    expect(isPrime(2n ** 127n - 1n)).toBe(true); // 39 digits, beyond the deterministic bound
    expect(isPrime(561n)).toBe(false); // Carmichael
    expect(isPrime(3215031751n)).toBe(false); // strong pseudoprime to bases 2, 3, 5, 7
    expect(isPrime(3317044064679887385961981n)).toBe(false); // the bound itself is a strong pseudoprime to bases ≤ 37
    expect(isPrime(2n ** 67n - 1n)).toBe(false); // Cole: 193707721 × 761838257287
  });
});

describe('factorisation', () => {
  const f = (n: bigint) => factorise(n).factors.map(([p, e]) => `${p}^${e}`).join(' ');
  it('known factorisations', () => {
    expect(f(2024n)).toBe('2^3 11^1 23^1');
    expect(f(221n)).toBe('13^1 17^1');
    expect(f(1n)).toBe('');
    expect(f(2n ** 67n - 1n)).toBe('193707721^1 761838257287^1');
    expect(f(10n ** 20n)).toBe('2^20 5^20');
    expect(f(600851475143n)).toBe('71^1 839^1 1471^1 6857^1');
    expect(f(1000000007n * 1000000009n)).toBe('1000000007^1 1000000009^1');
  });
  it('gives up cleanly at the deadline', () => {
    const p = 2n ** 61n - 1n, q = 2n ** 89n - 1n;
    const r = factorise(p * q, Date.now() - 1);
    expect(r.left).toEqual([p * q]);
  });
});

describe('neighbours and report', () => {
  it('next / previous prime', () => {
    expect(nextPrime(0n)).toBe(2n);
    expect(nextPrime(13n)).toBe(17n);
    expect(prevPrime(13n)).toBe(11n);
    expect(prevPrime(2n)).toBeNull();
    expect(nextPrime(10n ** 12n)).toBe(1000000000039n);
  });
  it('report', () => {
    const r = analyse(2024n);
    expect(r).toMatchObject({ prime: false, divisors: 16n, next: 2027n, prev: 2017n });
    expect(analyse(97n)).toMatchObject({ prime: true, certain: true, divisors: 2n });
    expect(analyse(0n)).toMatchObject({ prime: false, divisors: null, prev: null });
    expect(analyse(1n)).toMatchObject({ prime: false, divisors: 1n });
  });
  it('input', () => {
    expect(parseInput('1,000,000,007')).toBe(1000000007n);
    expect(parseInput('-5')).toHaveProperty('error');
    expect(parseInput('12a')).toHaveProperty('error');
    expect(parseInput('')).toHaveProperty('error');
    expect(parseInput('9'.repeat(41))).toHaveProperty('error');
    expect(parseInput('9'.repeat(40))).toBe(10n ** 40n - 1n);
  });
});
