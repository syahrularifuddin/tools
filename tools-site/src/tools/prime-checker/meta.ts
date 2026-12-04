import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'prime-checker',
  name: 'Prime Number Checker',
  description: 'Is it prime? Prime factorisation, number of divisors, and the next and previous primes, up to 40 digits.',
  category: 'math',
  keywords: ['prime', 'prime number', 'factorization', 'factorisation', 'factors', 'divisors', 'miller rabin'],
  aliases: ['bilangan prima', 'faktorisasi prima', 'is it prime'],
  icon: 'hash',
  related: ['gcd-lcm', 'factorial-calculator', 'modulo-calculator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p><strong>Primality</strong> uses the Miller–Rabin test with exact big integers. For numbers below 3.3 × 10²⁴ testing the first 13 primes as bases (2 to 41) is proven to be exact. Above that, 32 extra random bases are added; a composite number passes each random round with probability at most 1/4, so the chance of a wrong "prime" is below 4⁻³², about 1 in 10¹⁹. A "not prime" answer is always certain.</p>
<p><strong>Factorisation</strong> divides out every prime up to 10,000, then splits what is left with Pollard's rho method (Brent's variant), checking each piece with Miller–Rabin. Numbers whose second-largest prime factor has 20+ digits can take too long; after a few seconds the remaining part is shown as composite.</p>
<p>The number of divisors is <code>(e₁ + 1)(e₂ + 1)…</code> for the prime powers <code>p₁^e₁ · p₂^e₂ · …</code>. The work runs in a background thread, so typing never freezes the page.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Number: '221' }, expect: '13 × 17' };
