<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { makeClamp, validate, clampAt, COMMON_WIDTHS } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { minSize: '16', maxSize: '32', minVw: '320', maxVw: '1280', root: '16', unit: 'rem', property: 'font-size' });

  const c = $derived({ minSize: parseNum(s.minSize), maxSize: parseNum(s.maxSize), minVw: parseNum(s.minVw), maxVw: parseNum(s.maxVw), root: parseNum(s.root) });
  const error = $derived(validate(c));
  const r = $derived(error ? null : makeClamp(c, s.unit === 'px' ? 'px' : 'rem'));
  const prop = $derived(s.property.trim() || 'font-size');
  const rows = $derived(error ? [] : COMMON_WIDTHS.map((w) => ({ width: `${fmt(w)}px`, size: `${fmt(clampAt(c, w), { max: 2 })}px` })));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Min size" bind:value={s.minSize} suffix="px" min={0.0001} />
      <NumberInput label="Max size" bind:value={s.maxSize} suffix="px" min={0.0001} />
      <NumberInput label="Min viewport" bind:value={s.minVw} suffix="px" min={0} hint="Below this, the min size." />
      <NumberInput label="Max viewport" bind:value={s.maxVw} suffix="px" min={1} hint="Above this, the max size." />
    </div>
    <NumberInput label="Root font size" bind:value={s.root} suffix="px" min={0.0001} hint="Used to write rem; browsers default to 16." />
    <Segmented label="Output unit" bind:value={s.unit} options={[{ value: 'rem', label: 'rem' }, { value: 'px', label: 'px' }]} />
    <TextField label="CSS property" bind:value={s.property} mono hint="For the copied declaration, e.g. padding or gap." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard tone="primary" size="md" label="clamp()" value={r.css} copy="{prop}: {r.css};" sub="Copy gives {prop}: …;" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Slope" value="{fmt(r.slopeVw, { max: 4 })}vw" sub="{fmt(r.slope, { max: 6 })} px per px of width" />
        <ResultCard size="sm" label="Intercept" value="{fmt(r.intercept, { max: 4 })}px" sub="{fmt(r.intercept / c.root, { max: 4 })}rem at a 0px viewport" />
      </div>
      <section class="card p-5 grid gap-2 text-sm" aria-labelledby="clamp-steps">
        <h2 id="clamp-steps" class="font-semibold">The maths</h2>
        <p class="font-mono break-words">slope = ({fmt(c.maxSize)} − {fmt(c.minSize)}) ÷ ({fmt(c.maxVw)} − {fmt(c.minVw)}) = {fmt(r.slope, { max: 6 })}</p>
        <p class="font-mono break-words">intercept = {fmt(c.minSize)} − {fmt(r.slope, { max: 6 })} × {fmt(c.minVw)} = {fmt(r.intercept, { max: 4 })}px</p>
        <p class="font-mono break-words">preferred = {fmt(r.intercept, { max: 4 })}px + {fmt(r.slopeVw, { max: 4 })}vw</p>
      </section>
      <section class="card p-5 grid gap-2 min-w-0 overflow-hidden" aria-labelledby="clamp-live">
        <h2 id="clamp-live" class="text-sm font-semibold">Live at this window width</h2>
        <p class="font-bold leading-tight break-words" style:font-size={r.css}>Resize the window to watch me scale</p>
      </section>
      <DataTable caption="Size by viewport width" maxHeight="none"
        columns={[{ key: 'width', label: 'Viewport', align: 'right' }, { key: 'size', label: 'Size', align: 'right' }]} {rows} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
