<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import CodeInput from '../json-studio/CodeInput.svelte';
  import CodeOutput from '../json-studio/CodeOutput.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import { lazy } from '../json-studio/lazy.svelte';

  let { slug }: { slug: string } = $props();
  const SAMPLE = '{\n  "shop": {\n    "products": [\n      { "name": "Kopi", "price": 8, "tags": ["drink"] },\n      { "name": "Teh", "price": 12.5, "tags": ["drink"] },\n      { "name": "Roti", "price": 20, "sale": true, "tags": ["food"] }\n    ],\n    "owner": { "name": "Ana", "city": "Jakarta" }\n  }\n}';
  const s = toolState(slug, { text: SAMPLE, path: '$.shop.products[?(@.price < 15)].name' });
  const examples = ['$.shop.products[*].name', '$..price', '$.shop.products[?(@.price < 15)].name', '$.shop.products[?(@.sale)]', '$.shop.products[-1:]', '$..tags[0]', '$.shop.products.length'];

  const L = lazy(async () => ({ ...(await import('../json-studio/logic')), ...(await import('./logic')) }));
  const src = debounced(() => s.text);
  const parsed = $derived(L.m?.parseJson(src.value));
  const res = $derived(parsed?.ok ? L.m!.queryJson(parsed.value, s.path) : null);
  const nodes = $derived(res && 'nodes' in res ? res.nodes : []);
  const out = $derived(L.m ? L.m.stringify(nodes.map((n) => n.value), 2) : '');
  const LIMIT = 2000;
  const short = (t: string) => (t.length > 200 ? t.slice(0, 199) + '…' : t);
  const rows = $derived(nodes.slice(0, LIMIT).map((n) => ({ path: n.path, value: short(L.m!.stringify(n.value, '')) })));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="JSONPath query" bind:value={s.path} mono placeholder="$.store.items[*].name"
      error={res && 'error' in res ? `Column ${res.col}: ${res.error}` : ''} />
    <div class="flex flex-wrap gap-2" role="group" aria-label="Example queries">
      {#each examples as ex (ex)}
        <button type="button" class="chip font-mono text-xs" aria-pressed={s.path === ex} onclick={() => (s.path = ex)}>{ex}</button>
      {/each}
    </div>
    <CodeInput label="JSON" bind:value={s.text} accept=".json,application/json,text/plain" rows={12} />
  </div>
  <div class="grid gap-4 min-w-0">
    {#if !src.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste JSON to query it.</div>
    {:else if !parsed || !L.m}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else if !parsed.ok}
      <CodeOutput label="JSON" problem={L.m.problemAt(src.value, parsed.error.message, parsed.error.line, parsed.error.col)} />
    {:else if res && 'error' in res}
      <div class="card p-5 grid gap-2" role="status">
        <p class="font-semibold text-danger">Query problem at column {res.col}</p>
        <p class="text-fg-2">{res.error}</p>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (scrollable code must be keyboard-reachable) -->
        <pre class="rounded-md bg-subtle p-3 font-mono text-[13px] overflow-x-auto" tabindex="0" role="region" aria-label="Where the problem is">{s.path}{'\n' + ' '.repeat(res.col - 1)}^</pre>
      </div>
    {:else}
      <ResultCard tone="primary" label="Matches" copy={null} value={nodes.length ? `${fmtInt(nodes.length)} ${nodes.length === 1 ? 'match' : 'matches'}` : 'No matches'}
        sub={nodes.length ? '' : 'Check key names (they are case-sensitive) or try $..name to search everywhere.'} />
      {#if nodes.length}
        <CodeOutput label="Matched values (JSON array)" text={out} filename="jsonpath-result.json" mime="application/json" />
        <DataTable caption={nodes.length > LIMIT ? `First ${fmtInt(LIMIT)} paths` : 'Paths'} {rows} columns={[{ key: 'path', label: 'Path' }, { key: 'value', label: 'Value' }]} />
      {/if}
    {/if}
  </div>
</div>
