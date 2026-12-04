<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseUrl, type ParsedUrl } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { url: 'https://example.com:8080/docs/guide/intro.html?lang=en&tag=a&tag=b#install' });

  const res = $derived(parseUrl(s.url));
  const error = $derived('error' in res ? res.error : '');
  const r = $derived('error' in res ? null : (res as ParsedUrl));
  const rows = $derived(r ? [
    ['Protocol', r.protocol],
    ['Username', r.username],
    ['Password', r.password],
    ['Hostname', r.hostname],
    ['Port', r.port || (r.defaultPort ? `${r.defaultPort} (default)` : '')],
    ['Path', r.pathname],
    ['Query', r.search],
    ['Fragment', r.hash],
    ['Full URL', r.href],
  ] : []);
</script>

<div class="grid gap-6">
  <div class="card p-5 grid gap-4">
    <TextField label="URL" bind:value={s.url} mono inputmode="url" {error}
      hint={r?.assumed ? 'No scheme given, so https:// is assumed.' : 'Only parsed in this page. Nothing is opened or requested.'} />
  </div>

  {#if r}
    <div class="grid gap-4 lg:grid-cols-2 lg:items-start">
      <div class="grid gap-4 min-w-0">
        <ResultCard label="Host" tone="primary" value={r.hostname || '(none)'} copy={r.hostname || null} sub={r.origin ? `Origin: ${r.origin}` : 'This scheme has no origin.'} />
        <ul class="card divide-y divide-line">
          {#each rows as [k, v] (k)}
            <li class="flex items-center gap-3 px-4 py-2 min-h-12">
              <span class="w-24 shrink-0 text-sm text-fg-2">{k}</span>
              <span class="flex-1 min-w-0 font-mono text-sm [overflow-wrap:anywhere] {v ? '' : 'text-fg-3'}">{v || '—'}</span>
              {#if v}<CopyButton text={v} iconOnly label="Copy {k.toLowerCase()}" />{/if}
            </li>
          {/each}
        </ul>
      </div>
      <div class="grid gap-4 min-w-0">
        {#if r.segments.length}
          <div class="card p-4 grid gap-2">
            <h2 class="text-sm font-semibold">Path segments ({r.segments.length})</h2>
            <ol class="flex flex-wrap gap-1.5">
              {#each r.segments as seg, i (i)}<li class="rounded-full bg-subtle border border-line px-2.5 py-0.5 font-mono text-[13px] [overflow-wrap:anywhere]"><span class="text-fg-3">{i + 1}</span> {seg}</li>{/each}
            </ol>
          </div>
        {/if}
        {#if r.params.length}
          <DataTable caption="Query parameters ({r.params.length})" columns={[{ key: 'k', label: 'Key' }, { key: 'v', label: 'Value (decoded)' }]}
            rows={r.params.map(([k, v]) => ({ k, v }))} filename="query-parameters.csv" />
        {:else}
          <div class="card p-4 text-sm text-fg-2">No query parameters.</div>
        {/if}
      </div>
    </div>
  {/if}
</div>
