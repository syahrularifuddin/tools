<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { extractQuery, parseQuery, toObject } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { q: 'https://example.com/search?q=halo+tools&tag=dev&tag=privacy&page=2&note=caf%C3%A9' });

  const pairs = $derived(parseQuery(extractQuery(s.q)));
  const json = $derived(JSON.stringify(toObject(pairs), null, 2));
  const keys = $derived(new Set(pairs.map(([k]) => k)).size);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Query string or URL" bind:value={s.q} rows={4} mono hint="Paste a full link or just the part after ?. A + counts as a space." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if pairs.length}
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" tone="primary" label="Parameters" value={String(pairs.length)} copy={null} />
        <ResultCard size="sm" label="Unique keys" value={String(keys)} copy={null} />
      </div>
      <DataTable caption="Decoded parameters" columns={[{ key: 'n', label: '#', align: 'right' }, { key: 'k', label: 'Key' }, { key: 'v', label: 'Value' }]}
        rows={pairs.map(([k, v], i) => ({ n: i + 1, k, v }))} csvRows={pairs.map(([k, v], i) => ({ n: i + 1, k, v }))} filename="query-parameters.csv" />
      <div class="card p-4 grid gap-2 min-w-0">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-sm font-semibold">JSON</h2>
          <CopyButton text={json} iconOnly label="Copy JSON" />
        </div>
        <pre class="font-mono text-sm whitespace-pre-wrap [overflow-wrap:anywhere] bg-subtle rounded-md p-3">{json}</pre>
        <p class="hint">Repeated keys become arrays.</p>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{s.q.trim() ? 'No parameters found. A query looks like a=1&b=2.' : 'Paste a query string or link.'}</div>
    {/if}
  </div>
</div>
