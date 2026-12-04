<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { VP_UNITS, DEVICES, convertVp, validateViewport, fluidClamp, clampAt, validateClamp, type VpUnit } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    w: '1440', h: '900', bar: '0', v: '10', unit: 'vw',
    minSize: '16', maxSize: '24', minVw: '360', maxVw: '1280', root: '16',
  });

  const vp = $derived({ width: parseNum(s.w), height: parseNum(s.h), toolbar: s.bar.trim() ? parseNum(s.bar) : 0 });
  const vpError = $derived(validateViewport(vp));
  const v = $derived(parseNum(s.v));
  const unit = $derived(s.unit as VpUnit);
  const px = $derived(!vpError && Number.isFinite(v) ? convertVp(v, unit, 'px', vp) : NaN);
  const rows = $derived(Number.isFinite(px) ? VP_UNITS.map((u) => ({ unit: u, value: `${fmt(convertVp(px, 'px', u, vp), { max: 4 })}${u}` })) : []);

  /** Reads this browser's own viewport: 100vw, and 100lvh / 100svh via hidden probes. */
  function useMine() {
    const probe = (h: string) => {
      const el = document.createElement('div');
      el.style.cssText = `position:fixed;top:0;left:0;width:0;height:${h};visibility:hidden;pointer-events:none`;
      document.body.append(el);
      const r = el.getBoundingClientRect().height;
      el.remove();
      return r;
    };
    const large = probe('100lvh') || window.innerHeight;
    const small = probe('100svh') || window.innerHeight;
    s.w = String(window.innerWidth);
    s.h = String(Math.round(large));
    s.bar = String(Math.max(0, Math.round(large - small)));
  }

  const UNIT_OPTS = [
    { value: 'px', label: 'px' }, { value: 'vw', label: 'vw (viewport width)' }, { value: 'vh', label: 'vh (viewport height)' },
    { value: 'vmin', label: 'vmin (smaller side)' }, { value: 'vmax', label: 'vmax (larger side)' },
    { value: 'svh', label: 'svh (small: toolbars shown)' }, { value: 'lvh', label: 'lvh (large: toolbars hidden)' }, { value: 'dvh', label: 'dvh (dynamic)' },
  ];

  const c = $derived({ minSize: parseNum(s.minSize), maxSize: parseNum(s.maxSize), minVw: parseNum(s.minVw), maxVw: parseNum(s.maxVw), root: parseNum(s.root) });
  const cError = $derived(validateClamp(c));
  const fluid = $derived(cError ? null : fluidClamp(c));
  const samples = $derived(cError ? [] : [...new Set([320, c.minVw, 768, 1024, c.maxVw, 1920])].sort((a, b) => a - b)
    .map((w) => ({ width: `${fmt(w)}px`, size: `${fmt(clampAt(c, w), { max: 2 })}px` })));
</script>

<div class="grid gap-8">
  <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
    <div class="card p-5 grid gap-4">
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Viewport width" bind:value={s.w} suffix="px" min={1} />
        <NumberInput label="Viewport height" bind:value={s.h} suffix="px" min={1} />
      </div>
      <NumberInput label="Browser toolbar height" bind:value={s.bar} suffix="px" min={0} allowEmpty
        hint="Mobile browser UI that can hide. svh and dvh subtract it; dvh is taken with toolbars showing, as on page load." />
      <div role="group" aria-label="Device sizes" class="flex flex-wrap gap-2">
        {#each DEVICES as d (d.name)}
          <button type="button" class="chip" aria-pressed={vp.width === d.w && vp.height === d.h}
            onclick={() => { s.w = String(d.w); s.h = String(d.h); s.bar = '0'; }}>{d.name}</button>
        {/each}
      </div>
      <button type="button" class="btn btn-secondary justify-self-start" onclick={useMine}>Use my current viewport</button>
      <div class="border-t border-line pt-4 grid grid-cols-2 gap-3">
        <NumberInput label="Value" bind:value={s.v} />
        <Select label="Unit" bind:value={s.unit} options={UNIT_OPTS} />
      </div>
    </div>

    <div class="grid gap-4 min-w-0">
      {#if Number.isFinite(px)}
        <ResultCard tone="primary" label="In pixels" value="{fmt(px, { max: 2 })}px" copy={String(Number(px.toFixed(4)))}
          sub="{fmt(v, { max: 4 })}{unit} on a {fmt(vp.width)} × {fmt(vp.height)} viewport" />
        <DataTable caption="{fmt(px, { max: 2 })}px in every unit" maxHeight="none"
          columns={[{ key: 'unit', label: 'Unit' }, { key: 'value', label: 'Value', align: 'right' }]} {rows} />
      {:else}
        <div class="card p-5 text-fg-2" role="status">{vpError ?? 'Enter a value to convert.'}</div>
      {/if}
    </div>
  </div>

  <section aria-labelledby="clamp-h" class="grid gap-4">
    <h2 id="clamp-h" class="section-title">Fluid type with clamp()</h2>
    <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
      <div class="card p-5 grid gap-4">
        <div class="grid grid-cols-2 gap-3">
          <NumberInput label="Min font size" bind:value={s.minSize} suffix="px" />
          <NumberInput label="Max font size" bind:value={s.maxSize} suffix="px" />
          <NumberInput label="Min viewport width" bind:value={s.minVw} suffix="px" min={0} />
          <NumberInput label="Max viewport width" bind:value={s.maxVw} suffix="px" min={0} />
        </div>
        <NumberInput label="Root font size" bind:value={s.root} suffix="px" min={0.0001} />
      </div>
      <div class="grid gap-4 min-w-0">
        {#if fluid}
          <ResultCard tone="primary" size="md" label="font-size" value={fluid.css} copy="font-size: {fluid.css};"
            sub="{fmt(c.minSize)}px at {fmt(c.minVw)}px wide, growing to {fmt(c.maxSize)}px at {fmt(c.maxVw)}px" />
          <DataTable caption="Resulting size by viewport width" maxHeight="none"
            columns={[{ key: 'width', label: 'Viewport width', align: 'right' }, { key: 'size', label: 'Font size', align: 'right' }]} rows={samples} />
        {:else}
          <div class="card p-5 text-fg-2" role="status">{cError}</div>
        {/if}
      </div>
    </div>
  </section>
</div>
