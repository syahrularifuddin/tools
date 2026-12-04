<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import CodeInput from '../json-studio/CodeInput.svelte';
  import CodeOutput from '../json-studio/CodeOutput.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import { lazy } from '../json-studio/lazy.svelte';
  import type { Style } from './logic';

  let { slug, mode = 'flatten' }: { slug: string; mode?: string } = $props();
  const NESTED = '{\n  "user": {\n    "name": "Ana",\n    "address": { "city": "Jakarta", "zip": "10110" },\n    "tags": ["admin", "editor"]\n  },\n  "active": true\n}';
  const FLAT = '{\n  "user.name": "Ana",\n  "user.address.city": "Jakarta",\n  "user.tags[0]": "admin",\n  "user.tags[1]": "editor",\n  "active": true\n}';
  const s = toolState(slug, { text: mode === 'unflatten' ? FLAT : NESTED, mode, style: 'bracket', numeric: true });

  const L = lazy(async () => ({ ...(await import('../json-studio/logic')), ...(await import('./logic')) }));
  const src = debounced(() => s.text);
  const result = $derived.by(() => {
    if (!L.m) return null;
    const { parseJson, problemAt, stringify, flatten, unflatten } = L.m;
    const parsed = parseJson(src.value);
    if (!parsed.ok) return { problem: problemAt(src.value, parsed.error.message, parsed.error.line, parsed.error.col), text: '' };
    if (s.mode === 'flatten') return { problem: null, text: stringify(flatten(parsed.value, s.style as Style), 2) };
    const r = unflatten(parsed.value, s.numeric);
    return 'error' in r ? { problem: problemAt('', r.error), text: '' } : { problem: null, text: stringify(r.value, 2) };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Direction" bind:value={s.mode} options={[{ value: 'flatten', label: 'Flatten' }, { value: 'unflatten', label: 'Unflatten' }]} />
    <CodeInput label={s.mode === 'flatten' ? 'Nested JSON' : 'Flat JSON'} bind:value={s.text} accept=".json,application/json,text/plain" rows={12} />
    {#if s.mode === 'flatten'}
      <Segmented label="Array indexes" bind:value={s.style} options={[{ value: 'bracket', label: 'a.b[0]' }, { value: 'dot', label: 'a.b.0' }]} />
    {:else}
      <Toggle label="Numbers make arrays" bind:checked={s.numeric} hint="a.0 becomes an array item; off keeps 0 as an object key. [0] is always an index." />
    {/if}
  </div>
  <div class="grid gap-4 min-w-0">
    {#if !src.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste a JSON object to {s.mode} it.</div>
    {:else if !result}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else}
      <CodeOutput label={s.mode === 'flatten' ? 'Flat JSON' : 'Nested JSON'} text={result.text} problem={result.problem}
        filename={s.mode === 'flatten' ? 'flat.json' : 'nested.json'} mime="application/json" />
    {/if}
  </div>
</div>
