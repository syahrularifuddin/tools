// Read a query string (or the query of a full URL) into decoded key/value pairs.

/** The query part of the input: after "?" and before "#"; a bare "a=1&b=2" is used as is. */
export function extractQuery(input: string): string {
  const t = input.trim();
  const q = t.indexOf('?');
  if (q >= 0) return t.slice(q + 1).split('#')[0];
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(t)) return ''; // a full URL with no query
  return t.replace(/^#/, '');
}

/** Decoded pairs in order; "+" is a space; repeated keys are kept. Malformed escapes become U+FFFD. */
export function parseQuery(query: string): [string, string][] {
  return [...new URLSearchParams(query)];
}

/** Repeated keys become arrays, in order of appearance. */
export function toObject(pairs: [string, string][]): Record<string, string | string[]> {
  const m = new Map<string, string | string[]>();
  for (const [k, v] of pairs) {
    const prev = m.get(k);
    m.set(k, prev === undefined ? v : Array.isArray(prev) ? [...prev, v] : [prev, v]);
  }
  return Object.fromEntries(m); // own data properties, so a "__proto__" key is safe
}
