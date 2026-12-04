<script lang="ts">
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import CodeInput from '../json-studio/CodeInput.svelte';
  import CodeOutput from '../json-studio/CodeOutput.svelte';
  import { debounced } from '../json-studio/debounce.svelte';
  import { lazy } from '../json-studio/lazy.svelte';
  import type { Json } from '../json-studio/logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    a: '{\n  "name": "Halo Tools",\n  "version": 1,\n  "tags": ["json", "local"],\n  "owner": { "city": "Jakarta" }\n}',
    b: '{\n  "owner": { "city": "Bandung", "team": "Core" },\n  "name": "Halo Tools",\n  "version": 2,\n  "tags": ["json"]\n}',
  });
  const a = debounced(() => s.a);
  const b = debounced(() => s.b);
  const L = lazy(async () => ({ ...(await import('../json-studio/logic')), ...(await import('./logic')) }));
  const pa = $derived(L.m?.parseJson(a.value));
  const pb = $derived(L.m?.parseJson(b.value));
  const changes = $derived(pa?.ok && pb?.ok ? L.m!.diffJson(pa.value, pb.value) : []);
  const count = (k: string) => changes.filter((c) => c.kind === k).length;

  const LIMIT = 2000;
  const stringify = (v: Json) => L.m!.stringify(v, '');
  const show = (v: Json | undefined) => { if (v === undefined) return ''; const t = stringify(v); return t.length > 200 ? t.slice(0, 199) + '…' : t; };
  const label = { added: 'Added', removed: 'Removed', changed: 'Changed' };
  const rows = $derived(changes.slice(0, LIMIT).map((c) => ({ kind: label[c.kind], path: c.path, from: show(c.from), to: show(c.to) })));
  const csvRows = $derived(changes.map((c) => ({ kind: label[c.kind], path: c.path, from: c.from === undefined ? '' : stringify(c.from), to: c.to === undefined ? '' : stringify(c.to) })));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <CodeInput label="Original JSON" bind:value={s.a} accept=".json,application/json,text/plain" rows={9} />
    <CodeInput label="Changed JSON" bind:value={s.b} accept=".json,application/json,text/plain" rows={9} />
  </div>
  <div class="grid gap-4 min-w-0">
    {#if !a.value.trim() || !b.value.trim()}
      <div class="card p-5 text-fg-2" role="status">Paste JSON in both boxes to compare them.</div>
    {:else if !pa || !pb || !L.m}
      <div class="card p-5 text-fg-2" role="status">{L.error || 'Loading…'}</div>
    {:else if !pa.ok}
      <CodeOutput label="Original JSON" problem={{ ...L.m.problemAt(a.value, pa.error.message, pa.error.line, pa.error.col), message: `Original JSON: ${pa.error.message}` }} />
    {:else if !pb.ok}
      <CodeOutput label="Changed JSON" problem={{ ...L.m.problemAt(b.value, pb.error.message, pb.error.line, pb.error.col), message: `Changed JSON: ${pb.error.message}` }} />
    {:else}
      <ResultCard tone="primary" label="Differences" copy={null}
        value={changes.length ? `${fmtInt(changes.length)} ${changes.length === 1 ? 'difference' : 'differences'}` : 'No differences'}
        sub={changes.length ? `${fmtInt(count('added'))} added · ${fmtInt(count('removed'))} removed · ${fmtInt(count('changed'))} changed` : 'Same data (key order ignored).'} />
      {#if changes.length}
        <DataTable caption={changes.length > LIMIT ? `First ${fmtInt(LIMIT)} changes (CSV has all)` : 'Changes'} filename="json-diff.csv" {rows} {csvRows}
          columns={[{ key: 'kind', label: 'Change' }, { key: 'path', label: 'Path' }, { key: 'from', label: 'Before' }, { key: 'to', label: 'After' }]} />
      {/if}
    {/if}
  </div>
</div>
