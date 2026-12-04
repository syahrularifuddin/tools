<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt, fmtPercent } from '../../lib/num';
  import { simplify, nearest, heightFor, widthFor, validateSides } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { w: '1920', h: '1080', newW: '1280', newH: '1440' });

  const PRESETS = [[1920, 1080], [1280, 720], [3840, 2160], [2560, 1440], [1440, 900], [1024, 768], [2560, 1080], [1080, 1920], [1080, 1350], [1080, 1080]];

  const w = $derived(parseNum(s.w));
  const h = $derived(parseNum(s.h));
  const error = $derived(validateSides(w, h));
  const ratio = $derived(error ? null : simplify(w, h));
  const near = $derived(error ? null : nearest(w, h));
  const label = $derived(ratio ? `${fmtInt(ratio[0])}:${fmtInt(ratio[1])}` : '');

  const nw = $derived(parseNum(s.newW));
  const nh = $derived(parseNum(s.newH));
  const px = (n: number) => `${fmt(n, { max: 2 })} px`;
  const approx = (n: number) => (Number.isInteger(Number(n.toFixed(9))) ? '' : `≈ ${fmtInt(Math.round(n))} px when rounded`);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Width" bind:value={s.w} suffix="px" min={0} />
      <NumberInput label="Height" bind:value={s.h} suffix="px" min={0} />
    </div>
    <div role="group" aria-label="Common sizes" class="flex flex-wrap gap-2">
      {#each PRESETS as [pw, ph] (`${pw}x${ph}`)}
        <button type="button" class="chip" aria-pressed={w === pw && h === ph} onclick={() => { s.w = String(pw); s.h = String(ph); }}>{pw}×{ph}</button>
      {/each}
    </div>
    <div class="border-t border-line pt-4 grid gap-3">
      <p class="text-sm font-semibold">Resize keeping {label || 'the ratio'}</p>
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="New width" bind:value={s.newW} suffix="px" min={0} allowEmpty />
        <NumberInput label="New height" bind:value={s.newH} suffix="px" min={0} allowEmpty />
      </div>
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if ratio && near}
      <ResultCard tone="primary" label="Aspect ratio" value={label}
        sub="{fmt(w)} × {fmt(h)} divided by their greatest common divisor" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="As a decimal" value="{fmt(w / h, { max: 4 })}:1" />
        <ResultCard size="sm" label="Nearest common ratio" value={near.label}
          sub={Math.abs(near.error) < 5e-5 ? 'Exact match' : `Off by ${fmtPercent(Math.abs(near.error), 2)}`} />
        {#if Number.isFinite(nw) && nw > 0}
          <ResultCard size="sm" label="Height at {fmt(nw)} px wide" value={px(heightFor(nw, ratio[0], ratio[1]))} sub={approx(heightFor(nw, ratio[0], ratio[1]))} />
        {/if}
        {#if Number.isFinite(nh) && nh > 0}
          <ResultCard size="sm" label="Width at {fmt(nh)} px high" value={px(widthFor(nh, ratio[0], ratio[1]))} sub={approx(widthFor(nh, ratio[0], ratio[1]))} />
        {/if}
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
