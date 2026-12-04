// The one place that changes location from script. Same-origin paths only.
export function go(path: string): void {
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error('same-origin paths only');
  // eslint-disable-next-line no-restricted-properties, no-restricted-syntax -- vetted same-origin navigation
  window.location.assign(path);
}
