<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { snap, scale, scaleCss, validateUnit, columnWidth, span, validateLayout, layoutCss } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { unit: '8', v: '13', steps: '12', container: '1200', cols: '12', gutter: '24', margin: '24' });

  const unit = $derived(parseNum(s.unit));
  const unitError = $derived(validateUnit(unit));
  const v = $derived(parseNum(s.v));
  const sn = $derived(!unitError && Number.isFinite(v) ? snap(v, unit) : null);
  const steps = $derived(Math.round(parseNum(s.steps)));
  const values = $derived(!unitError && steps >= 1 && steps <= 64 ? scale(unit, steps) : []);
  const scaleRows = $derived(values.map((p, i) => ({ token: `--space-${i + 1}`, mult: `${i + 1}×`, px: `${fmt(p)}px`, rem: `${fmt(p / 16, { max: 4 })}rem` })));

  const l = $derived({ container: parseNum(s.container), columns: parseNum(s.cols), gutter: parseNum(s.gutter), margin: parseNum(s.margin) });
  const lError = $derived(validateLayout(l));
  const col = $derived(lError ? 0 : columnWidth(l));
  const onGrid = (n: number) => !unitError && Math.abs(n / unit - Math.round(n / unit)) < 1e-9;
  const pct = (n: number) => `${(n / l.container) * 100}%`;
</script>

<div class="grid gap-8">
  <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
    <div class="card p-5 grid gap-4">
      <NumberInput label="Grid unit" bind:value={s.unit} suffix="px" min={0.0001} />
      <div role="group" aria-label="Grid presets" class="flex flex-wrap gap-2 -mt-1">
        {#each [4, 8] as g (g)}
          <button type="button" class="chip" aria-pressed={unit === g} onclick={() => (s.unit = String(g))}>{g} px grid</button>
        {/each}
      </div>
      <NumberInput label="Value to snap" bind:value={s.v} suffix="px" />
      <NumberInput label="Scale steps" bind:value={s.steps} integer min={1} max={64} />
    </div>
    <div class="grid gap-4 min-w-0">
      {#if sn}
        <ResultCard tone="primary" label="Nearest on the {fmt(unit)} px grid" value="{fmt(sn.nearest)}px"
          sub="{fmt(v)}px is {fmt(Math.abs(v - sn.nearest), { max: 4 })}px {v === sn.nearest ? 'away (already on the grid)' : v < sn.nearest ? 'below it' : 'above it'}" />
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="Round down" value="{fmt(sn.down)}px" />
          <ResultCard size="sm" label="Round up" value="{fmt(sn.up)}px" />
        </div>
      {:else}
        <div class="card p-5 text-fg-2" role="status">{unitError ?? 'Enter a value to snap.'}</div>
      {/if}
      {#if scaleRows.length}
        <DataTable caption="Spacing scale" maxHeight="20rem"
          columns={[{ key: 'token', label: 'Token' }, { key: 'mult', label: 'Multiple', align: 'right' }, { key: 'px', label: 'Pixels', align: 'right' }, { key: 'rem', label: 'Rem (16px root)', align: 'right' }]}
          rows={scaleRows} />
        <div class="flex justify-end"><CopyButton text={scaleCss(values)} label="Copy scale as CSS" /></div>
      {/if}
    </div>
  </div>

  <section aria-labelledby="cols-h" class="grid gap-4">
    <h2 id="cols-h" class="section-title">Column layout</h2>
    <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
      <div class="card p-5 grid grid-cols-2 gap-3">
        <NumberInput label="Container width" bind:value={s.container} suffix="px" min={1} />
        <NumberInput label="Columns" bind:value={s.cols} integer min={1} max={48} />
        <NumberInput label="Gutter" bind:value={s.gutter} suffix="px" min={0} />
        <NumberInput label="Outer margin" bind:value={s.margin} suffix="px" min={0} />
      </div>
      <div class="grid gap-4 min-w-0">
        {#if !lError}
          <ResultCard tone="primary" label="Column width" value="{fmt(col, { max: 3 })}px"
            sub={onGrid(col) ? `On the ${fmt(unit)} px grid` : unitError ? '' : `Not on the ${fmt(unit)} px grid; nearest is ${fmt(snap(col, unit).nearest)}px`} />
          <div class="card p-4" aria-hidden="true">
            <div class="flex h-16 bg-subtle rounded-md" style:padding-inline={pct(l.margin)} style:column-gap={pct(l.gutter)}>
              {#each Array.from({ length: l.columns }, (_, i) => i) as i (i)}
                <div class="flex-1 bg-primary/25 border-x border-primary/40"></div>
              {/each}
            </div>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {#each [2, 3, 4, 6].filter((n) => n < l.columns) as n (n)}
              <ResultCard size="sm" label="{n} columns span" value="{fmt(span(l, n), { max: 3 })}px" copy={null} />
            {/each}
            <ResultCard size="sm" label="Content width" value="{fmt(span(l, l.columns), { max: 3 })}px" copy={null} />
          </div>
          <div class="flex justify-end"><CopyButton text={layoutCss(l)} label="Copy layout as CSS" /></div>
        {:else}
          <div class="card p-5 text-fg-2" role="status">{lError}</div>
        {/if}
      </div>
    </div>
  </section>
</div>
