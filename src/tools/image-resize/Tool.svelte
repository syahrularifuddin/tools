<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import Batch from '../image-convert/Lazy.svelte';
  import Range from '../../components/Range.svelte';
    import type { OutFormat } from '../image-convert/formats';
  import { planResize, validateResize, type ResizeMode } from './logic';

  let { slug, batch = false }: { slug: string; batch?: boolean } = $props();
  const s = toolState(slug, { mode: 'fit', width: '1280', height: '1280', percent: '50', noEnlarge: true, format: 'same', quality: 90 });

  const input = $derived({
    mode: s.mode as ResizeMode, width: s.width.trim() ? parseNum(s.width) : NaN, height: s.height.trim() ? parseNum(s.height) : NaN,
    percent: parseNum(s.percent), noEnlarge: s.noEnlarge,
  });
  const error = $derived(validateResize(input));
  const process = $derived.by(() => {
    if (error) return null;
    const r = { ...input }, o = { format: s.format as OutFormat | 'same', quality: s.quality / 100, suffix: '-resized' };
    return async (f: File) => (await import('../image-convert/image')).processFile(f, (w, h) => planResize(w, h, r), o);
  });
  const modes = [
    { value: 'fit', label: 'Fit inside' }, { value: 'fill', label: 'Fill & crop' },
    { value: 'stretch', label: 'Exact size' }, { value: 'percent', label: 'Percent' },
  ];
  const hints: Record<string, string> = {
    fit: 'Keeps the shape; the image fits inside width × height. Leave one empty to set only the other.',
    fill: 'Keeps the shape; covers width × height exactly and trims the overflow from the centre.',
    stretch: 'Exactly width × height; the image is squeezed or stretched if the shape differs.',
    percent: 'Scales both sides by the same percentage.',
  };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <Batch {process} multiple zipName="resized-images.zip"
    empty={batch
      ? 'Choose many images to resize them all to the same size, then download them as a ZIP.'
      : 'Choose an image to resize it. Large downsizes are done in halving steps for a sharper result.'} />

  <div class="card p-5 grid gap-4">
    <Segmented label="Resize mode" bind:value={s.mode} options={modes} />
    <p class="hint -mt-2">{hints[s.mode]}</p>
    {#if s.mode === 'percent'}
      <NumberInput label="Scale" bind:value={s.percent} suffix="%" min={0.1} max={1000} />
    {:else}
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Width" bind:value={s.width} suffix="px" integer min={1} max={16384} allowEmpty={s.mode === 'fit'} />
        <NumberInput label="Height" bind:value={s.height} suffix="px" integer min={1} max={16384} allowEmpty={s.mode === 'fit'} />
      </div>
    {/if}
    {#if error}<p class="hint-error" role="status">{error}</p>{/if}
    <Toggle label="Don't enlarge smaller images" bind:checked={s.noEnlarge} hint="Upscaling adds no detail, only blur." />
    <Select label="Save as" bind:value={s.format} options={[
      { value: 'same', label: 'Same as original' }, { value: 'jpeg', label: 'JPEG' }, { value: 'webp', label: 'WebP' }, { value: 'png', label: 'PNG' },
    ]} />
    {#if s.format !== 'png'}
      <Range label="Quality" bind:value={s.quality} min={1} max={100} suffix="%" hint="Used for JPEG and WebP output." />
    {/if}
  </div>
</div>
