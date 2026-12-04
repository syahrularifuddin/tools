<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInt } from '../../lib/num';
  import { printLength, pixelsFor, fitDpi, quality, validateDpi, PAPERS, type LenUnit } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { w: '4000', h: '3000', dpi: '300', unit: 'cm', pw: '20', ph: '30' });

  const w = $derived(parseNum(s.w));
  const h = $derived(parseNum(s.h));
  const dpi = $derived(parseNum(s.dpi));
  const unit = $derived(s.unit as LenUnit);
  const pxOk = $derived(w > 0 && h > 0 && Number.isFinite(w + h));
  const error = $derived(validateDpi(dpi) ?? (pxOk ? null : 'Enter the image size in pixels'));
  const len = (n: number, u: LenUnit) => fmt(n, { max: u === 'mm' ? 1 : 2 });
  const size = (u: LenUnit) => `${len(printLength(w, dpi, u), u)} × ${len(printLength(h, dpi, u), u)} ${u}`;

  const pw = $derived(parseNum(s.pw));
  const ph = $derived(parseNum(s.ph));
  const need = $derived(!validateDpi(dpi) && pw > 0 && ph > 0 ? [Math.ceil(pixelsFor(pw, dpi, unit) - 1e-9), Math.ceil(pixelsFor(ph, dpi, unit) - 1e-9)] : null);

  const papers = $derived(pxOk ? PAPERS.map((p) => {
    const d = fitDpi(w, h, p.w, p.h);
    const dims = unit === 'in' ? `${fmt(p.w / 25.4, { max: 2 })} × ${fmt(p.h / 25.4, { max: 2 })} in` : `${len(p.w / (unit === 'cm' ? 10 : 1), unit)} × ${len(p.h / (unit === 'cm' ? 10 : 1), unit)} ${unit}`;
    return { paper: p.name, size: dims, dpi: fmtInt(Math.floor(d)), q: quality(d), raw: Math.floor(d) };
  }) : []);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Image width" bind:value={s.w} suffix="px" min={1} />
      <NumberInput label="Image height" bind:value={s.h} suffix="px" min={1} />
    </div>
    <NumberInput label="Resolution" bind:value={s.dpi} suffix="DPI" min={1} />
    <div role="group" aria-label="Common resolutions" class="flex flex-wrap gap-2 -mt-1">
      {#each [[300, 'Photo / print'], [150, 'Poster'], [72, 'Screen']] as const as [d, note] (d)}
        <button type="button" class="chip" aria-pressed={dpi === d} onclick={() => (s.dpi = String(d))}>{d} DPI · {note}</button>
      {/each}
    </div>
    <Segmented label="Print units" bind:value={s.unit} options={[{ value: 'cm', label: 'cm' }, { value: 'mm', label: 'mm' }, { value: 'in', label: 'inches' }]} />
    <div class="border-t border-line pt-4 grid gap-3">
      <p class="text-sm font-semibold">Pixels needed for a print</p>
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Print width" bind:value={s.pw} suffix={s.unit} min={0} allowEmpty />
        <NumberInput label="Print height" bind:value={s.ph} suffix={s.unit} min={0} allowEmpty />
      </div>
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !error}
      <ResultCard tone="primary" label="Print size at {fmt(dpi)} DPI" value={size(unit)}
        sub="The largest print at this DPI · {unit === 'in' ? size('cm') : size('in')}" />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
    {#if need}
      <ResultCard size="sm" label="Pixels for {fmt(pw)} × {fmt(ph)} {unit} at {fmt(dpi)} DPI" value="{fmtInt(need[0])} × {fmtInt(need[1])} px"
        sub="{fmt((need[0] * need[1]) / 1e6, { max: 1 })} megapixels" />
    {/if}
    {#if papers.length}
      <DataTable caption="Fitted to common paper sizes" maxHeight="none"
        columns={[{ key: 'paper', label: 'Paper' }, { key: 'size', label: 'Size' }, { key: 'dpi', label: 'Effective DPI', align: 'right' }, { key: 'q', label: 'Quality' }]}
        rows={papers} />
      <p class="hint">Effective DPI is what you get when the whole image is scaled to fit the paper (either orientation, no margins). 300 DPI and up looks sharp at reading distance; posters seen from afar can go lower.</p>
    {/if}
  </div>
</div>
