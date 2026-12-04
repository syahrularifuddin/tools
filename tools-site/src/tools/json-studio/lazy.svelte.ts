import { onMount } from 'svelte';

// Load a tool's working code after the page is up, so the up-front JS stays within budget.
// `m` is null until the import resolves (usually a few milliseconds).
export function lazy<T>(load: () => Promise<T>): { readonly m: T | null; readonly error: string } {
  let m = $state.raw<T | null>(null);
  let error = $state('');
  onMount(() => {
    load().then((x) => (m = x)).catch(() => (error = 'Part of this tool failed to load. Reload the page to try again.'));
  });
  return { get m() { return m; }, get error() { return error; } };
}
