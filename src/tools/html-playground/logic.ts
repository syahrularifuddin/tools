// Pure helpers for the HTML/CSS playground. The preview never runs JavaScript and never loads
// anything from another address: HTML goes through DOMPurify (sanitize.ts), CSS through sanitizeCss.

export interface CssResult { css: string; blocked: number }

/** Resource reference that may load: in-memory data only. */
export const LOCAL_URL = /^\s*(data:|blob:|#)/i;

/**
 * Make CSS safe to apply: drop @import, neuter url() that isn't data:, and the functions that take
 * bare string URLs (image-set, src()). Hex and letter escapes are decoded first so `\75 rl(` can't
 * hide a url(); decoding them is lossless because they only stand for letters, digits and a few
 * punctuation characters.
 */
export function sanitizeCss(input: string): CssResult {
  let blocked = 0;
  let css = input
    .replace(/\\([0-9a-f]{1,6})[ \t\n]?/gi, (m, hex: string) => {
      const ch = String.fromCodePoint(Math.min(parseInt(hex, 16), 0x10ffff));
      return /^[a-z0-9(:/.@-]$/i.test(ch) ? ch : m;
    })
    .replace(/\\([g-z])/gi, '$1');
  css = css.replace(/@import\b[^;]*;?/gi, () => { blocked++; return ''; });
  // Renaming the function makes the whole declaration invalid, so the browser drops it (even an unclosed url().
  css = css.replace(/\burl\(\s*(?!['"]?\s*data:)|(?:-webkit-)?image-set\(|\bsrc\(/gi, () => { blocked++; return 'blocked('; });
  return { css, blocked };
}

/**
 * Any attribute can carry CSS: SVG presentation attributes (fill, mask, filter, clip-path,
 * marker-*) take url(). Returns the value to keep, the neutered style, or null to drop the attribute.
 */
export function cleanAttr(name: string, value: string): { value: string | null; blocked: number } {
  const style = name.toLowerCase() === 'style';
  // A same-document SVG reference (gradient, mask, filter by id) loads nothing.
  if (!style && /^\s*url\(\s*#[\w.-]+\s*\)\s*$/.test(value)) return { value, blocked: 0 };
  const r = sanitizeCss(value);
  if (!r.blocked) return { value, blocked: 0 };
  return { value: style ? r.css : null, blocked: r.blocked };
}

/**
 * Remove on* event handler attributes from markup before it is parsed at all. Chrome reports a CSP
 * violation for every handler it parses, even in an inert DOMParser document, so they go first;
 * DOMPurify still removes any form this misses.
 */
export function stripHandlers(html: string): { html: string; removed: string[] } {
  const removed: string[] = [];
  const out = html.replace(/<[a-z][^>]*>/gi, (tag) =>
    tag.replace(/([\s/"'])(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, (_m, sep: string, name: string) => {
      removed.push(name.toLowerCase());
      return sep;
    }));
  return { html: out, removed };
}

/** Count top-level-ish rules for the summary: every `{` that opens a block. */
export function countRules(css: string): number {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  return (stripped.match(/{/g) ?? []).length;
}

export interface Removed { elements: string[]; attributes: string[] }

/** "Removed 1 element (script) and 2 attributes (onclick, href)." or null if nothing was removed. */
export function removedSummary(r: Removed, cssBlocked: number): string | null {
  const parts: string[] = [];
  const list = (xs: string[]) => [...new Set(xs)].join(', ');
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (r.elements.length) parts.push(`${plural(r.elements.length, 'element')} (${list(r.elements)})`);
  if (r.attributes.length) parts.push(`${plural(r.attributes.length, 'attribute')} (${list(r.attributes)})`);
  if (cssBlocked) parts.push(`${plural(cssBlocked, 'external CSS reference')}`);
  if (!parts.length) return null;
  return `Removed ${parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0]}.`;
}

/** Base sheet for the preview: a light "page" independent of the site theme, like a fresh browser tab. */
export const BASE_CSS = `:host { display: block; contain: paint; background: #ffffff; color: #1f2329; font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; padding: 16px; overflow: auto; }
a { color: #1d4ed8; }
img, svg, video { max-width: 100%; height: auto; }`;

export const SAMPLE_HTML = `<article class="card">
  <span class="badge">New</span>
  <h2>Hello from the playground</h2>
  <p>Edit the HTML and CSS on the left. The preview updates as you type, with scripts and remote files removed.</p>
  <ul>
    <li>Shadow root: your CSS can't leak into the page</li>
    <li>No JavaScript runs here</li>
  </ul>
</article>`;

export const SAMPLE_CSS = `.card {
  max-width: 28rem;
  padding: 1.25rem 1.5rem;
  border: 1px solid #d0d5dd;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgb(16 24 40 / 0.08);
}
.badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  background: #e0e9ff;
  color: #1e3a8a;
  font-size: 0.8rem;
  font-weight: 600;
}
h2 { margin: 0.5rem 0; font-size: 1.4rem; }`;
