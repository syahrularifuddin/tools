// Add UTM campaign tags to a link. Existing utm_* tags are replaced; other parameters and the
// #fragment stay as they were.
import { cleanUrl, matcher } from '../url-cleaner/logic';
import { encodePart, withQuery } from '../query-string-builder/logic';

export interface Utm { url: string; source: string; medium: string; campaign: string; term: string; content: string; id: string }

export const UTM_FIELDS = ['source', 'medium', 'campaign', 'id', 'term', 'content'] as const;
const REQUIRED = { url: 'Enter the page address.', source: 'Required, e.g. newsletter or instagram.', medium: 'Required, e.g. email or social.', campaign: 'Required, e.g. spring_sale.' } as const;

export function validateUtm(u: Utm): Partial<Record<keyof Utm, string>> {
  const out: Partial<Record<keyof Utm, string>> = {};
  for (const [k, msg] of Object.entries(REQUIRED) as [keyof Utm, string][]) if (!u[k].trim()) out[k] = msg;
  if (!out.url && /\s/.test(u.url.trim())) out.url = 'A URL cannot contain spaces.';
  return out;
}

/** The tagged URL. Adds https:// when the address has no scheme. `lower` lowercases the tag values. */
export function buildUtm(u: Utm, lower = false): string {
  let url = u.url.trim();
  if (!/^[a-z][a-z\d+.-]*:/i.test(url) || /^[^/:]+:\d+(?:[/?#]|$)/.test(url)) url = `https://${url.replace(/^\/\//, '')}`;
  url = cleanUrl(url, matcher(['utm_*'])).url;
  const q = UTM_FIELDS
    .map((f) => [f, (lower ? u[f].toLowerCase() : u[f]).trim()] as const)
    .filter(([, v]) => v)
    .map(([f, v]) => `utm_${f}=${encodePart(v)}`)
    .join('&');
  return withQuery(url, q);
}
