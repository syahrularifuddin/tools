import type { Pattern } from './patterns';

/** Does the pattern match the value? (A find pattern: anywhere in it; a validator: the whole value.) */
export function matches(p: Pattern, value: string): boolean {
  return new RegExp(p.pattern, p.flags.replace(/[gy]/g, '')).test(value);
}

export function search(list: Pattern[], q: string, cat: string): Pattern[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((p) => (!cat || p.cat === cat)
    && words.every((w) => `${p.name} ${p.desc} ${p.cat} ${p.id}`.toLowerCase().includes(w)));
}

/** Fragment for the Regex Tester: its examples become the test text, one per line. */
export function testerHash(p: Pattern): string {
  // Validators are anchored, so they need m to test each example line; find patterns need g.
  const flags = [...new Set(`${p.flags}g${p.find ? '' : 'm'}`)].join('');
  return new URLSearchParams({ pattern: p.pattern, flags, text: [...p.ok, ...p.bad].join('\n'), tab: 'matches' }).toString();
}
