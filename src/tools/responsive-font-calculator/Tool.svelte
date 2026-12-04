<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { parseClamp, parseWidths, fromSizes, sizesAt, makeClamp, validate } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    mode: 'sizes', minSize: '16', maxSize: '32', minVw: '320', maxVw: '1280', root: '16',
    clamp: 'clamp(1.125rem, 0.9rem + 1.125vw, 1.75rem)', widths: '320, 375, 414, 768, 1024, 1280, 1440, 1920',
  });

  const root = $derived(parseNum(s.root));
  const c = $derived({ minSize: parseNum(s.minSize), maxSize: parseNum(s.maxSize), minVw: parseNum(s.minVw), maxVw: parseNum(s.maxVw), root });
  const parsed = $derived.by(() => {
    if (s.mode === 'clamp') return parseClamp(s.clamp, root);
    return validate(c) ?? fromSizes(c);
  });
  const widths = $derived(parseWidths(s.widths));
  const error = $derived(typeof parsed === 'string' ? parsed : typeof widths === 'string' ? widths : null);
  const rows = $derived(typeof parsed === 'string' || typeof widths === 'string' ? [] : sizesAt(parsed, widths, root));
  const css = $derived(s.mode === 'clamp' ? s.clamp.trim().replace(/;$/, '') : error ? '' : makeClamp(c).css);
  const span = $derived(rows.length ? `${fmt(rows[0].px, { max: 2 })}px at ${fmt(rows[0].width)}px → ${fmt(rows[rows.length - 1].px, { max: 2 })}px at ${fmt(rows[rows.length - 1].width)}px` : '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Segmented label="Start from" bind:value={s.mode} options={[{ value: 'sizes', label: 'Min and max size' }, { value: 'clamp', label: 'A clamp() value' }]} />
    {#if s.mode === 'clamp'}
      <TextField label="clamp() value" bind:value={s.clamp} mono hint="px, rem or vw, e.g. clamp(1rem, 0.5rem + 2vw, 2rem)." />
    {:else}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Min size" bind:value={s.minSize} suffix="px" min={0.0001} />
        <NumberInput label="Max size" bind:value={s.maxSize} suffix="px" min={0.0001} />
        <NumberInput label="Min viewport" bind:value={s.minVw} suffix="px" min={0} />
        <NumberInput label="Max viewport" bind:value={s.maxVw} suffix="px" min={1} />
      </div>
    {/if}
    <NumberInput label="Root font size" bind:value={s.root} suffix="px" min={0.0001} hint="What 1rem is; browsers default to 16." />
    <TextField label="Viewport widths" bind:value={s.widths} mono hint="In px, separated by commas or spaces." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <ResultCard tone="primary" size="md" label="Font size range" value={span} copy={css ? `font-size: ${css};` : null} sub={css ? `font-size: ${css}` : ''} />
      <DataTable caption="Size and line height by viewport width" maxHeight="none" filename="responsive-font-sizes.csv"
        columns={[
          { key: 'width', label: 'Viewport', align: 'right' }, { key: 'px', label: 'Font size', align: 'right' },
          { key: 'rem', label: 'In rem', align: 'right' }, { key: 'lh', label: 'Line height', align: 'right' },
        ]}
        rows={rows.map((r) => ({ width: `${fmt(r.width)}px`, px: `${fmt(r.px, { max: 2 })}px`, rem: `${fmt(r.rem, { max: 4 })}rem`, lh: `${fmt(r.lineHeight)}px (${fmt(r.ratio, { max: 3 })})` }))}
        csvRows={rows.map((r) => ({ width: r.width, px: Number(r.px.toFixed(4)), rem: Number(r.rem.toFixed(4)), lh: r.lineHeight }))} />
      <section class="card p-5 grid gap-3 min-w-0 overflow-hidden" aria-labelledby="rf-spec">
        <h2 id="rf-spec" class="text-sm font-semibold">Specimen</h2>
        {#each rows.filter((_, i) => i === 0 || i === rows.length - 1) as r (r.width)}
          <div class="min-w-0">
            <p class="hint">At {fmt(r.width)}px: {fmt(r.px, { max: 2 })}px / {fmt(r.lineHeight)}px</p>
            <p class="break-words" style:font-size="{r.px}px" style:line-height="{r.lineHeight}px">The quick brown fox jumps over the lazy dog, then naps on two lines of text.</p>
          </div>
        {/each}
      </section>
    {/if}
  </div>
</div>
