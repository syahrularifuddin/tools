// Tool input state: in memory by default. Two optional sources on load:
//  1. the URL fragment (#a=1&b=2), written only when the user presses "Copy link with values";
//  2. localStorage, only if the user switched on "Remember my inputs" for this tool.
// The shell's Reset / Copy link / Remember controls talk to this module through window events.
import { onMount } from 'svelte';
import { read, write, remove, remembers } from './storage';
import { copyText, toast } from './clipboard';
import { currentHash, currentPath, pageUrlWithHash, replaceUrl } from './url';

type Value = string | number | boolean | string[] | number[] | Record<string, unknown>[] ;
export type State = Record<string, Value>;

export function encodeState(s: State, defaults: State): string {
  const p = new URLSearchParams();
  for (const k of Object.keys(defaults)) {
    const v = s[k];
    p.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
  }
  return p.toString();
}

/** Decode a fragment against the defaults' types. Unknown keys and bad values are ignored. */
export function decodeState(hash: string, defaults: State): Partial<State> {
  const out: Partial<State> = {};
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  for (const [k, d] of Object.entries(defaults)) {
    const raw = p.get(k);
    if (raw == null) continue;
    if (typeof d === 'string') out[k] = raw.slice(0, 20000);
    else if (typeof d === 'number') { const n = Number(raw); if (Number.isFinite(n)) out[k] = n; }
    else if (typeof d === 'boolean') out[k] = raw === 'true';
    else { try { const v = JSON.parse(raw); if (Array.isArray(v) === Array.isArray(d)) out[k] = v; } catch { /* ignore */ } }
  }
  return out;
}

function pickKnown(src: unknown, defaults: State): Partial<State> {
  if (!src || typeof src !== 'object') return {};
  const out: Partial<State> = {};
  for (const k of Object.keys(defaults)) {
    const v = (src as State)[k];
    if (v !== undefined && typeof v === typeof defaults[k]) out[k] = v;
  }
  return out;
}

/**
 * Create the reactive input state for a tool.
 * `slug` keys storage; `defaults` sets the shape and the first-load values.
 * Optional `onReset` runs after Reset (e.g. to clear non-input UI state).
 */
export function toolState<T extends State>(slug: string, defaults: T, onReset?: () => void): T {
  const s = $state(structuredClone(defaults)) as T;
  const key = `in:${slug}`;
  // Saving is off until onMount has restored the inputs, and stays off unless the user opted in.
  let remember = $state(false);

  onMount(() => {
    if (remembers(slug)) Object.assign(s, pickKnown(read(key, null), defaults));
    if (currentHash().length > 1) Object.assign(s, decodeState(currentHash(), defaults));
    remember = remembers(slug);

    const onResetEv = () => {
      Object.assign(s, structuredClone(defaults));
      if (currentHash()) replaceUrl(currentPath());
      onReset?.();
    };
    const onLink = async () => {
      // Copy only: the values are not written into the address bar or history.
      const url = pageUrlWithHash(encodeState(s, defaults));
      toast((await copyText(url)) ? 'Link with values copied' : 'Could not copy the link');
    };
    const onRemember = (e: Event) => {
      remember = (e as CustomEvent<boolean>).detail;
      if (remember) write(key, s);
      else remove(key);
    };
    window.addEventListener('ht:reset', onResetEv);
    window.addEventListener('ht:copylink', onLink);
    window.addEventListener('ht:remember', onRemember);
    return () => {
      window.removeEventListener('ht:reset', onResetEv);
      window.removeEventListener('ht:copylink', onLink);
      window.removeEventListener('ht:remember', onRemember);
    };
  });

  $effect(() => {
    if (!remember) return;
    // Reading every field tracks it. (Not $state.snapshot: that adds ~0.3 KB gzip of runtime to every page.)
    // ponytail: one synchronous write per change; debounce it if huge remembered inputs make typing lag.
    write(key, JSON.parse(JSON.stringify(s)));
  });

  return s;
}
