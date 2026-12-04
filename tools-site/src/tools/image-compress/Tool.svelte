<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Select from '../../components/Select.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { onMount } from 'svelte';
  import Batch from '../image-convert/Lazy.svelte';
  import Range from '../image-convert/Range.svelte';
  import type { OutFormat } from '../image-convert/formats';
  import { targetBytes } from './logic';

  let { slug, preset = '', batch = false }: { slug: string; preset?: string; batch?: boolean } = $props();
  const quick = preset === 'optimize';
  const s = toolState(slug, { format: quick ? 'webp' : 'same', mode: 'quality', quality: quick ? 80 : 75, target: '200', keepSmaller: true });

  let avif = $state(false);
  onMount(() => { import('../image-convert/image').then((m) => m.canEncodeAvif()).then((ok) => (avif = ok)); });
  const formats = $derived([
    { value: 'same', label: 'Keep format' }, { value: 'jpeg', label: 'JPEG' }, { value: 'webp', label: 'WebP' },
    ...(avif ? [{ value: 'avif', label: 'AVIF' }] : []), { value: 'png', label: 'PNG (lossless)' },
  ]);
  const target = $derived(targetBytes(parseNum(s.target)));

  const process = $derived.by(() => {
    const o = { format: s.format as OutFormat | 'same', quality: s.quality / 100, mode: s.mode, target, keepSmaller: s.keepSmaller };
    if (o.mode === 'target' && !o.target) return null;
    return async (f: File) => (await import('./run')).compress(f, o);
  });
  const lossless = $derived(s.format === 'png');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <Batch {process} multiple compare zipName="compressed-images.zip"
    empty={quick
      ? 'Choose images to turn them into smaller WebP files in one step. Everything runs in this tab.'
      : batch
        ? 'Choose many images to compress them all with the same settings, then download a ZIP.'
        : 'Choose an image to see how small it gets at each quality, with a before/after preview.'} />

  <div class="card p-5 grid gap-4">
    {#if quick}
      <p class="text-sm text-fg-2">Images are saved as <strong class="text-fg">WebP</strong>, which keeps transparency and is usually much smaller than JPEG or PNG.</p>
      <Range label="Quality" bind:value={s.quality} min={1} max={100} suffix="%" hint="80 % is a good balance for photos and screenshots." />
    {:else}
      <Select label="Save as" bind:value={s.format} options={formats} hint="Keep format re-encodes JPEG and WebP; GIF and BMP become PNG." />
      {#if lossless}
        <p class="hint">PNG is lossless, so quality doesn't apply. For a much smaller file, save as WebP or JPEG.</p>
      {:else}
        <Segmented label="Compress by" bind:value={s.mode} options={[{ value: 'quality', label: 'Quality' }, { value: 'target', label: 'Target size' }]} />
        {#if s.mode === 'target'}
          <NumberInput label="Target size" bind:value={s.target} suffix="kB" min={0.1} hint="The highest quality that fits is found by trial encodes (PNG originals can't be targeted when kept as PNG)." />
        {:else}
          <Range label="Quality" bind:value={s.quality} min={1} max={100} suffix="%" hint="60–80 % usually looks the same as the original at a fraction of the size." />
        {/if}
      {/if}
      <Toggle label="Keep the original if it's smaller" bind:checked={s.keepSmaller} hint="Only when the format stays the same." />
    {/if}
    <p class="hint">Re-encoding drops camera metadata (EXIF, GPS) and applies the EXIF rotation.</p>
  </div>
</div>
