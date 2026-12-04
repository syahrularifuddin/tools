<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { iRefresh } from '../../lib/icons';
  import { generate, validate, MAX_DECIMALS } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { min: '1', max: '100', count: '1', decimals: false, places: '2', unique: false, sorted: false });
  const input = $derived({
    min: parseNum(s.min), max: parseNum(s.max), count: parseNum(s.count),
    decimals: s.decimals ? parseNum(s.places) : 0, unique: s.unique,
  });
  const error = $derived(validate(input));

  // The last draw is output, not input: it changes only when Generate is pressed.
  let drawn = $state<{ values: number[]; places: number; summary: string } | null>(null);

  function run() {
    if (error) return;
    const i = input;
    const n = i.count;
    drawn = {
      values: generate(i), places: i.decimals,
      summary: `${fmt(n)} ${n === 1 ? 'number' : 'numbers'} from ${fmt(i.min)} to ${fmt(i.max)}${i.unique && n > 1 ? ', no repeats' : ''}`,
    };
  }
  onMount(run);

  const shown = $derived(drawn ? (s.sorted ? [...drawn.values].sort((a, b) => a - b) : drawn.values) : []);
  const places = $derived(drawn?.places ?? 0);
  const show = (v: number) => fmt(v, { min: places, max: places });
  const copyText = $derived(shown.map((v) => v.toFixed(places)).join('\n'));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Min" bind:value={s.min} />
      <NumberInput label="Max" bind:value={s.max} />
    </div>
    <NumberInput label="How many" bind:value={s.count} integer min={1} max={10000} />
    <div class="grid">
      <Toggle label="Decimals" bind:checked={s.decimals} />
      {#if s.decimals}
        <NumberInput label="Decimal places" bind:value={s.places} integer min={1} max={MAX_DECIMALS} />
      {/if}
      <Toggle label="No repeats" bind:checked={s.unique} hint="Each value at most once" />
      <Toggle label="Sort results" bind:checked={s.sorted} />
    </div>
    <button type="button" class="btn btn-primary" onclick={run} disabled={!!error}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>Generate</span>
    </button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
    <div class="rounded-lg border p-4 sm:p-5 min-w-0 bg-tint border-primary/20">
      <div class="flex items-start justify-between gap-3">
        <p class="text-[13px] font-medium text-fg-2">{drawn ? drawn.summary : 'Result'}</p>
        {#if drawn}<CopyButton text={copyText} iconOnly label="Copy numbers" />{/if}
      </div>
      {#if !drawn}
        <p class="mt-1 text-fg-2">Press Generate to draw numbers.</p>
      {:else if shown.length === 1}
        <output aria-live="polite" class="block mt-1 font-bold tracking-tight tabular text-primary text-[clamp(2rem,8vw,3rem)] leading-tight break-all">{show(shown[0])}</output>
      {:else}
        <div role="region" tabindex="0" aria-label="Generated numbers" class="mt-2 max-h-96 overflow-auto rounded-md">
          <output aria-live="polite" class="flex flex-wrap gap-2 tabular">
            {#each shown as v, i (i)}<span class="rounded-md bg-surface border border-line px-2.5 py-1 font-semibold">{show(v)}</span>{/each}
          </output>
        </div>
      {/if}
    </div>
  </div>
</div>
