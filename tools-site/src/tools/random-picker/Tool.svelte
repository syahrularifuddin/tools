<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { iRefresh, iTrash } from '../../lib/icons';
  import { parseList, pickN, shuffleList, validatePick, without } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { list: 'Ana\nBudi\nCitra\nDewi\nEko\nFajar', mode: 'pick', count: '1', remove: false }, () => (history = []));
  const items = $derived(parseList(s.list));
  const count = $derived(s.mode === 'pick' ? parseNum(s.count) : items.length);
  const error = $derived(validatePick(items, count));

  type Draw = { id: number; kind: 'pick' | 'shuffle'; items: string[] };
  let history = $state<Draw[]>([]);
  let nextId = 0;
  const latest = $derived(history[0]);

  function run() {
    if (error) return;
    const kind: Draw['kind'] = s.mode === 'shuffle' ? 'shuffle' : 'pick';
    const out = kind === 'pick' ? pickN(items, count) : shuffleList(items);
    history = [{ id: nextId++, kind, items: out }, ...history].slice(0, 20);
    if (kind === 'pick' && s.remove) s.list = without(items, out).join('\n');
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Items, one per line" bind:value={s.list} rows={8}
      hint="{fmt(items.length)} {items.length === 1 ? 'item' : 'items'}" />
    <Segmented label="Mode" bind:value={s.mode} options={[{ value: 'pick', label: 'Pick winners' }, { value: 'shuffle', label: 'Shuffle all' }]} />
    {#if s.mode === 'pick'}
      <NumberInput label="How many to pick" bind:value={s.count} integer min={1} />
      <Toggle label="Remove picked items" bind:checked={s.remove} hint="Take winners out of the list after each draw" />
    {/if}
    <button type="button" class="btn btn-primary" onclick={run} disabled={!!error}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>{s.mode === 'pick' ? 'Pick' : 'Shuffle'}</span>
    </button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
    <div class="rounded-lg border p-4 sm:p-5 min-w-0 bg-tint border-primary/20">
      <div class="flex items-start justify-between gap-3">
        <p class="text-[13px] font-medium text-fg-2">{latest ? (latest.kind === 'pick' ? (latest.items.length === 1 ? 'Winner' : 'Winners') : 'Shuffled list') : 'Result'}</p>
        {#if latest}<CopyButton text={latest.items.join('\n')} iconOnly label="Copy result" />{/if}
      </div>
      <output aria-live="polite" class="block mt-1">
        {#if !latest}
          <span class="text-fg-2">Press {s.mode === 'pick' ? 'Pick' : 'Shuffle'} to draw.</span>
        {:else if latest.items.length === 1}
          <span class="block font-bold tracking-tight text-primary text-[clamp(1.6rem,5vw,2.1rem)] leading-tight break-words">{latest.items[0]}</span>
        {:else}
          <ol class="grid gap-1 list-decimal pl-6 font-semibold break-words">
            {#each latest.items as x, i (i)}<li>{x}</li>{/each}
          </ol>
        {/if}
      </output>
    </div>

    {#if history.length > 1}
      <section aria-labelledby="picker-history-h" class="card">
        <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
          <h2 id="picker-history-h" class="text-sm font-semibold">History</h2>
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => (history = history.slice(0, 1))}>
            <span class="text-[15px] flex">{@html iTrash}</span><span>Clear</span>
          </button>
        </div>
        <ol class="divide-y divide-line text-sm">
          {#each history.slice(1) as d (d.id)}
            <li class="px-4 py-2 break-words"><span class="text-fg-3">{d.kind === 'pick' ? 'Picked' : 'Shuffled'}:</span> {d.items.join(', ')}</li>
          {/each}
        </ol>
      </section>
    {/if}
  </div>
</div>
