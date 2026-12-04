<script lang="ts">
  import type { Component, ComponentProps } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { MAX_FRAMES, MAX_INPUT_PIXELS, validateDelay, validatePlays, type Item } from './logic';
  import type FramesView from './Frames.svelte';

  let { slug, media = false }: { slug: string; media?: boolean } = $props();
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, {
    width: '480', delay: media ? '1500' : '500', loop: 'forever', plays: '3',
    fit: media ? 'cover' : 'contain', bg: '#ffffff', colors: '256', shared: false,
  });

  let items = $state.raw<Item[]>([]);
  let nextId = 0;
  let skipped = $state('');
  // Preview, encoder and frame list load with the first images.
  let Frames = $state.raw<Component<ComponentProps<typeof FramesView>> | null>(null);

  async function add(files: File[]) {
    let loadBitmap: (b: Blob) => Promise<ImageBitmap>;
    try { [{ loadBitmap }, { default: Frames }] = await Promise.all([import('../../lib/files'), import('./Frames.svelte')]); }
    catch { skipped = 'Part of this tool failed to load. Reload the page and try again.'; return; }
    const bad: string[] = [];
    const added: Item[] = [];
    for (const file of files) {
      if (items.length + added.length >= MAX_FRAMES) { bad.push(`${file.name} (limit of ${MAX_FRAMES} frames)`); continue; }
      try {
        const bmp = await loadBitmap(file);
        if (bmp.width * bmp.height > MAX_INPUT_PIXELS) { bmp.close(); bad.push(`${file.name} (over 50 megapixels)`); continue; }
        added.push({ id: nextId++, file, bmp });
      } catch { bad.push(`${file.name} (not a readable image)`); }
    }
    items = [...items, ...added];
    skipped = bad.length ? `Skipped: ${bad.join(', ')}.` : '';
  }
  function clear() { for (const i of items) i.bmp.close(); items = []; skipped = ''; }

  const delayError = $derived(validateDelay(parseNum(s.delay)));
  const playsError = $derived(s.loop === 'count' ? validatePlays(parseNum(s.plays)) : null);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <FileDrop label="Images" multiple accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" onfiles={add} hint="Frames play in the order shown; add more any time" />
      {#if skipped}<p class="hint-error" role="status">{skipped}</p>{/if}
      <div class="grid grid-cols-2 gap-4">
        <NumberInput label="Delay per frame" bind:value={s.delay} suffix="ms" min={20} max={60000} error={delayError ?? ''} />
        <NumberInput label="Width" bind:value={s.width} suffix="px" min={16} max={1000} integer hint="Height follows the first image" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <Select label="Looping" bind:value={s.loop} options={[{ value: 'forever', label: 'Loop forever' }, { value: 'once', label: 'Play once' }, { value: 'count', label: 'Play N times' }]} />
        {#if s.loop === 'count'}<NumberInput label="Plays" bind:value={s.plays} integer min={1} error={playsError ?? ''} />{/if}
      </div>
      <Segmented label="Fit" bind:value={s.fit} options={[{ value: 'contain', label: 'Fit inside' }, { value: 'cover', label: 'Fill and crop' }, { value: 'stretch', label: 'Stretch' }]} />
      <div class="grid grid-cols-2 gap-4 items-end">
        <label class="block"><span class="label">Background</span><input type="color" bind:value={s.bg} class="h-11 w-full rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" /></label>
        <Select label="Colours" bind:value={s.colors} options={['256', '128', '64', '32', '16'].map((v) => ({ value: v, label: `${v} colours` }))} />
      </div>
      <Toggle label="One palette for all frames" bind:checked={s.shared} hint="Smaller file and no colour flicker between frames; per-frame palettes look better when frames differ a lot." />
    </div>
  </div>

  {#if Frames && items.length}
    <Frames bind:items {s} {delayError} {playsError} onclear={clear} />
  {:else}
    <div class="grid gap-4 min-w-0">
      <div class="card p-5 text-fg-2">{media ? 'Add photos or screenshots to turn them into a slideshow GIF that plays anywhere, even where video does not.' : 'Add two or more images to make an animated GIF.'} Frames are sized to the first image and encoded in this tab; nothing is uploaded.</div>
    </div>
  {/if}
</div>
