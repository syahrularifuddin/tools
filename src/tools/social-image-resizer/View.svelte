<script lang="ts">
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import { parseNum } from '../../lib/num';
  import Batch from '../image-convert/Batch.svelte';
  import Range from '../image-convert/Range.svelte';
  import ColorInput from '../social-image-maker/ColorInput.svelte';
  import { SIZES, sizeFor } from '../social-image-maker/logic';
  import type { Anchor } from '../image-transform/logic';
  import type { Fit, State } from './logic';

  let { s, empty, initial = [] }: { s: State; empty: string; initial?: File[] } = $props();

  const dims = $derived(sizeFor(s.size, parseNum(s.w), parseNum(s.h)));
  const error = $derived('error' in dims ? dims.error : '');
  const process = $derived.by(() => {
    if ('error' in dims) return null;
    const { w, h, file } = dims, o = { ...s };
    return async (f: File) => {
      const [{ drawFile }, { place }] = await Promise.all([import('../image-border/draw'), import('./paint')]);
      return drawFile(f, (src) => place(src, w, h, o.fit as Fit, o.anchor as Anchor, o.background),
        { format: o.format as 'jpeg' | 'png', quality: o.quality / 100, suffix: `-${file}` });
    };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <Batch {process} multiple zipName="social-images.zip" {empty} {initial} />

  <div class="card p-5 grid gap-4">
    <Select label="Size" bind:value={s.size} options={SIZES.map((p) => ({ value: p.id, label: p.id === 'custom' ? p.label : `${p.label} · ${p.w} × ${p.h}` }))} />
    {#if s.size === 'custom'}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Width" bind:value={s.w} suffix="px" integer min={16} max={4096} />
        <NumberInput label="Height" bind:value={s.h} suffix="px" integer min={16} max={4096} />
      </div>
      {#if error}<p class="hint-error" role="status">{error}</p>{/if}
    {/if}
    <Segmented label="Fit" bind:value={s.fit} options={[{ value: 'fill', label: 'Crop to fill' }, { value: 'fit', label: 'Fit with bars' }, { value: 'blur', label: 'Fit on blur' }]} />
    {#if s.fit === 'fill'}
      <Segmented label="Keep" bind:value={s.anchor} options={[
        { value: 'center', label: 'Centre' }, { value: 'top', label: 'Top' }, { value: 'bottom', label: 'Bottom' }, { value: 'left', label: 'Left' }, { value: 'right', label: 'Right' },
      ]} />
    {:else if s.fit === 'fit'}
      <ColorInput label="Bar colour" bind:value={s.background} />
    {/if}
    <Segmented label="Save as" bind:value={s.format} options={[{ value: 'jpeg', label: 'JPEG' }, { value: 'png', label: 'PNG' }]} />
    {#if s.format === 'jpeg'}<Range label="Quality" bind:value={s.quality} min={40} max={100} suffix="%" />{/if}
    <p class="hint">Small photos are scaled up to the size, which can look soft. Platforms re-compress uploads, so JPEG at 85–90 % is plenty.</p>
  </div>
</div>
