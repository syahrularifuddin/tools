<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt } from '../../lib/num';
  import { PRESETS, screen, simplify, nearest, validateSides } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { w: '1920', h: '1080', diag: '24', unit: 'in' });

  const w = $derived(parseNum(s.w));
  const h = $derived(parseNum(s.h));
  const error = $derived(validateSides(w, h) ?? (Number.isInteger(w) && Number.isInteger(h) ? null : 'Pixels are whole numbers'));
  const ratio = $derived(error ? null : simplify(w, h));
  const near = $derived(error ? null : nearest(w, h));
  const cm = $derived(s.unit === 'cm');
  const diagIn = $derived(parseNum(s.diag) / (cm ? 2.54 : 1));
  const scr = $derived(error ? null : screen(w, h, diagIn));
  const len = (inches: number) => (cm ? `${fmt(inches * 2.54, { max: 1 })} cm` : `${fmt(inches, { max: 2 })} in`);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Width" bind:value={s.w} suffix="px" min={1} integer />
      <NumberInput label="Height" bind:value={s.h} suffix="px" min={1} integer />
    </div>
    <div role="group" aria-label="Common resolutions" class="flex flex-wrap gap-2">
      {#each PRESETS as p (p.name)}
        <button type="button" class="chip" aria-pressed={w === p.w && h === p.h} onclick={() => { s.w = String(p.w); s.h = String(p.h); }}>{p.name}</button>
      {/each}
    </div>
    <div class="border-t border-line pt-4 grid gap-3">
      <NumberInput label="Screen diagonal" bind:value={s.diag} suffix={s.unit} min={0} allowEmpty hint="Optional: for pixel density and physical size." />
      <Segmented label="Diagonal unit" bind:value={s.unit} options={[{ value: 'in', label: 'Inches' }, { value: 'cm', label: 'Centimetres' }]} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if ratio && near}
      <ResultCard tone="primary" label="Megapixels" value="{fmt((w * h) / 1e6, { max: 2 })} MP" copy={String((w * h) / 1e6)}
        sub="{fmtInt(w * h)} pixels in total" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Aspect ratio" value="{fmtInt(ratio[0])}:{fmtInt(ratio[1])}"
          sub={Math.abs(near.error) < 5e-5 ? '' : `Close to ${near.label}`} />
        <ResultCard size="sm" label="Total pixels" value={fmtInt(w * h)} />
        {#if scr}
          <ResultCard size="sm" label="Pixel density" value="{fmt(scr.ppi, { max: 1 })} PPI" copy={String(Number(scr.ppi.toFixed(2)))}
            sub="{fmt(scr.ppi / 2.54, { max: 1 })} pixels per cm" />
          <ResultCard size="sm" label="Dot pitch" value="{fmt(scr.dotPitchMm, { max: 4 })} mm" sub="Distance between pixel centres" />
          <ResultCard size="sm" label="Screen width" value={len(scr.widthIn)} />
          <ResultCard size="sm" label="Screen height" value={len(scr.heightIn)} />
        {/if}
      </div>
      {#if !scr}<p class="hint">Enter a screen diagonal above to see pixel density and physical size.</p>{/if}
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
