<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt, fmtInput } from '../../lib/num';
  import { toPx, fromPx, cssNum, cssScale, validateSizes, COMMON_PX, type CssUnit } from './logic';

  let { slug }: { slug: string } = $props();
  // `from` is the unit typed in last; `text` is what was typed there.
  const s = toolState(slug, { root: '16', parent: '16', from: 'px', text: '24' });

  const FIELDS: { u: CssUnit; label: string; suffix: string }[] = [
    { u: 'px', label: 'Pixels', suffix: 'px' },
    { u: 'rem', label: 'Rem', suffix: 'rem' },
    { u: 'em', label: 'Em', suffix: 'em' },
    { u: 'pt', label: 'Points', suffix: 'pt' },
    { u: 'pct', label: 'Percent of root', suffix: '%' },
  ];

  const root = $derived(parseNum(s.root));
  const parent = $derived(parseNum(s.parent));
  const error = $derived(validateSizes(root, parent));
  const typed = $derived(parseNum(s.text));
  const px = $derived(!error && Number.isFinite(typed) ? toPx(s.from as CssUnit, typed, root, parent) : NaN);

  function shown(u: CssUnit): string {
    if (u === s.from) return s.text;
    return Number.isFinite(px) ? fmtInput(fromPx(u, px, root, parent), 4) : '';
  }
  const rows = $derived(error ? [] : COMMON_PX.map((p) => ({ px: `${p}px`, rem: `${cssNum(p / root)}rem`, pt: `${cssNum(p * 0.75)}pt` })));
  const css = $derived(error ? '' : cssScale(COMMON_PX, root));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Root font size" bind:value={s.root} suffix="px" min={0.0001} hint="The html element; browsers default to 16." />
      <NumberInput label="Parent font size" bind:value={s.parent} suffix="px" min={0.0001} hint="Only em depends on this." />
    </div>
    <div class="border-t border-line pt-4 grid grid-cols-2 gap-3">
      {#each FIELDS as f (f.u)}
        <NumberInput label={f.label} suffix={f.suffix} allowEmpty class={f.u === 'px' ? 'col-span-2' : ''}
          bind:value={() => shown(f.u), (v) => { s.from = f.u; s.text = v; }} />
      {/each}
    </div>
    <p class="hint -mt-1">Type in any unit; the others follow.</p>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if Number.isFinite(px)}
      <ResultCard tone="primary" label="In rem" value="{fmt(fromPx('rem', px, root, parent), { max: 4 })}rem" copy="{cssNum(fromPx('rem', px, root, parent))}rem"
        sub="{fmt(px, { max: 4 })}px at a {fmt(root)}px root" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="In em" value="{fmt(fromPx('em', px, root, parent), { max: 4 })}em" copy="{cssNum(fromPx('em', px, root, parent))}em" />
        <ResultCard size="sm" label="In points" value="{fmt(px * 0.75, { max: 4 })}pt" copy="{cssNum(px * 0.75)}pt" />
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error ?? 'Enter a size to convert.'}</div>
    {/if}
    {#if rows.length}
      <DataTable caption="Common sizes at a {fmt(root)}px root" maxHeight="22rem"
        columns={[{ key: 'px', label: 'Pixels', align: 'right' }, { key: 'rem', label: 'Rem', align: 'right' }, { key: 'pt', label: 'Points', align: 'right' }]}
        {rows} />
      <div class="flex justify-end"><CopyButton text={css} label="Copy as CSS variables" /></div>
    {/if}
  </div>
</div>
