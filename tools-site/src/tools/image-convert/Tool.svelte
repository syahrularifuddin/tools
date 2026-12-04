<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import Field from '../../components/Field.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { onMount } from 'svelte';
  import Batch from './Lazy.svelte';
  import Range from './Range.svelte';
    import { LOSSY, FORMAT_NAMES, type InFormat, type OutFormat } from './formats';

  let { slug, from = '', to = 'webp', batch = false }: { slug: string; from?: string; to?: string; batch?: boolean } = $props();
  const s = toolState(slug, { format: to, quality: 90, background: '#ffffff' });

  let avif = $state(false);
  onMount(() => { import('./image').then((m) => m.canEncodeAvif()).then((ok) => (avif = ok)); });
  const formats = $derived([
    { value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }, { value: 'webp', label: 'WebP' },
    ...(avif ? [{ value: 'avif', label: 'AVIF' }] : []),
  ]);
  const fmt = $derived(s.format as OutFormat);
  const process = $derived.by(() => {
    const o = { format: fmt, quality: s.quality / 100, background: fmt === 'jpeg' ? s.background : null };
    return async (f: File) => (await import('./image')).processFile(f, (w, h) => ({ width: w, height: h }), o);
  });
  const fromName = $derived(FORMAT_NAMES[from as InFormat] ?? '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <Batch {process} multiple
    empty={batch || !fromName
      ? 'Choose one or more images. Each is converted here in your browser; download them one by one or as a ZIP.'
      : `Choose a ${fromName} image (or several). It is converted here in your browser and never uploaded.`}
    zipName="converted-images.zip" />

  <div class="card p-5 grid gap-4">
    <Segmented label="Convert to" bind:value={s.format} options={formats} />
    {#if LOSSY[fmt]}
      <Range label="Quality" bind:value={s.quality} min={1} max={100} suffix="%" hint="Lower is smaller with more visible artefacts. 80–90 suits photos." />
    {:else}
      <p class="hint">PNG is lossless: every pixel is kept, transparency too.</p>
    {/if}
    {#if fmt === 'jpeg'}
      <Field label="Background" hint="JPEG has no transparency; see-through areas get this colour.">
        {#snippet children({ id, describedby })}
          <input {id} type="color" bind:value={s.background} aria-describedby={describedby} class="h-11 w-20 rounded-sm border border-line-strong bg-surface p-1" />
        {/snippet}
      </Field>
    {/if}
    {#if fmt === 'avif' || (s.format === 'avif' && !avif)}
      <p class="hint">AVIF saving depends on your browser.</p>
    {/if}
    <p class="hint">Animated GIFs keep their first frame. Photo metadata (EXIF) is not copied to the new file.</p>
  </div>
</div>
