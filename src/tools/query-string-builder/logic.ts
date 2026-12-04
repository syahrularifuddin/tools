// Build a query string from key/value rows and attach it to a base URL.

/** encodeURIComponent that never throws: lone surrogates become U+FFFD. */
export function encodePart(s: string, plus = false): string {
  const e = encodeURIComponent(s.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '�'));
  return plus ? e.replace(/%20/g, '+') : e;
}

export interface Row { k: string; v: string }

/** Rows with an empty key are skipped. Keys are trimmed; values are kept as typed. */
export function buildQuery(rows: Row[], plus = false): string {
  return rows.filter((r) => r.k.trim()).map((r) => `${encodePart(r.k.trim(), plus)}=${encodePart(r.v, plus)}`).join('&');
}

/** Append a query to a URL, keeping its existing query and placing it before any #fragment. */
export function withQuery(base: string, query: string): string {
  const b = base.trim();
  if (!query) return b;
  const h = b.indexOf('#');
  const head = h >= 0 ? b.slice(0, h) : b;
  const hash = h >= 0 ? b.slice(h) : '';
  const sep = !head.includes('?') ? '?' : /[?&]$/.test(head) ? '' : '&';
  return `${head}${sep}${query}${hash}`;
}
