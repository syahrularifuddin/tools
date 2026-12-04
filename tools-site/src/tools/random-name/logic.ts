import * as random from '../../lib/random';
import { toCsv } from '../../lib/download';
import { female, male, last } from './data';

export type Rng = typeof random;
export type Gender = 'any' | 'female' | 'male';
export interface Person { first: string; last: string; email: string; username: string }

export const MAX_NAMES = 500;
export const DOMAIN = 'example.com'; // reserved for examples (RFC 2606), never a real inbox

/** Lowercase ASCII letters only: "Lucía" → "lucia", "Min-ji" → "minji". */
export const slugify = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export function validate(count: number): string | null {
  return Number.isInteger(count) && count >= 1 && count <= MAX_NAMES ? null : `Enter a whole number from 1 to ${MAX_NAMES}.`;
}

export function makePeople(count: number, gender: Gender, rng: Rng = random): Person[] {
  const firsts = gender === 'female' ? female : gender === 'male' ? male : [...female, ...male];
  return Array.from({ length: count }, () => {
    const f = rng.pick(firsts), l = rng.pick(last);
    const fs = slugify(f), ls = slugify(l);
    return { first: f, last: l, email: `${fs}.${ls}@${DOMAIN}`, username: `${fs}${ls.slice(0, 1)}${10 + rng.randBelow(90)}` };
  });
}

export function toText(people: Person[], email: boolean, username: boolean): string {
  return people.map((p) => [`${p.first} ${p.last}`, ...(email ? [p.email] : []), ...(username ? [p.username] : [])].join('\t')).join('\n');
}

export function toCsvText(people: Person[], email: boolean, username: boolean): string {
  return toCsv([
    ['First name', 'Last name', ...(email ? ['Email'] : []), ...(username ? ['Username'] : [])],
    ...people.map((p) => [p.first, p.last, ...(email ? [p.email] : []), ...(username ? [p.username] : [])]),
  ]);
}
