export const groups = [
  { value: 'request', label: 'Request' },
  { value: 'response', label: 'Response' },
  { value: 'caching', label: 'Caching' },
  { value: 'content', label: 'Content' },
  { value: 'cors', label: 'CORS' },
  { value: 'security', label: 'Security' },
];

/** A pasted header line ("Cache-Control: no-store") searches for its name only. */
export function headerQuery(q: string): string {
  const m = q.trim().match(/^([A-Za-z0-9-]+)\s*:/);
  return m ? m[1] : q;
}
