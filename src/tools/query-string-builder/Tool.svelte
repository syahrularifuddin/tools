<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { iPlus, iTrash } from '../../lib/icons';
  import { buildQuery, withQuery } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    base: 'https://example.com/search',
    rows: [{ k: 'q', v: 'halo tools' }, { k: 'lang', v: 'en' }, { k: 'page', v: '2' }],
    plus: false,
  });

  const query = $derived(buildQuery(s.rows, s.plus));
  const url = $derived(withQuery(s.base, query));

  function add() { s.rows.push({ k: '', v: '' }); }
  function remove(i: number) { s.rows.splice(i, 1); }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Base URL" bind:value={s.base} mono inputmode="url" hint="Optional. Its existing query and #fragment are kept." />
    <div class="grid gap-3">
      {#each s.rows as row, i (i)}
        <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 items-end">
          <TextField label="Key {i + 1}" bind:value={row.k} mono />
          <TextField label="Value {i + 1}" bind:value={row.v} mono />
          <button type="button" class="btn btn-ghost btn-icon" onclick={() => remove(i)} aria-label="Remove row {i + 1}" title="Remove row {i + 1}">
            <span class="text-[18px] flex">{@html iTrash}</span>
          </button>
        </div>
      {/each}
      <button type="button" class="btn btn-secondary justify-self-start" onclick={add}><span class="text-[16px] flex">{@html iPlus}</span>Add parameter</button>
    </div>
    <Toggle label="Encode spaces as +" bind:checked={s.plus} hint="Form style. Off writes %20, which works everywhere in a URL." />
  </div>

  <div class="grid gap-4 min-w-0">
    <ResultCard label="URL" tone="primary" size="md" value={url || '—'} copy={url || null} />
    <ResultCard label="Query string" size="sm" value={query || '(empty)'} copy={query || null}
      sub={query ? `${s.rows.filter((r) => r.k.trim()).length} parameters` : 'Add a key to start.'} />
  </div>
</div>
