<script lang="ts">
  import { onMount, type Component, type ComponentProps } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { ICO_SIZES } from './sizes';
  import type { Kind, Src } from './logic';
  import type ResultView from './Result.svelte';

  // kind: '' favicon package (image or text), 'text' text favicon, 'ico' image to .ico, 'app' iOS/Android app icons.
  let { slug, kind = '' }: { slug: string; kind?: Kind } = $props();

  const s = toolState(slug, {
    source: 'text', text: 'H', weight: '700', fg: '#ffffff', bg: '#1d5cf0', shape: 'rounded',
    pad: kind === 'app' ? '10' : '0', fill: kind === 'app', fillColor: '#ffffff',
    name: 'My site', sizes: ['16', '32', '48', '256'],
  });
  const mode = $derived(kind === 'text' ? 'text' : kind === '' ? s.source : 'image');
  let src = $state.raw<Src | null>(null);
  let loadErr = $state('');

  async function open(files: File[]) {
    const f = files[0];
    loadErr = '';
    try {
      const [{ loadBitmap }, { blobImage }] = await Promise.all([import('../../lib/files'), import('../../lib/media')]);
      let img: CanvasImageSource, w: number, h: number;
      try {
        const b = await loadBitmap(f);
        [img, w, h] = [b, b.width, b.height];
      } catch {
        const el = await blobImage(f); // SVG and other formats createImageBitmap can't read
        [img, w, h] = [el, el.naturalWidth || 512, el.naturalHeight || 512];
      }
      if (w * h > 50e6) { loadErr = 'That image is over 50 megapixels. Use a smaller one; icons never need more than 1024 px.'; return; }
      src = { name: f.name, img, w, h };
    } catch {
      loadErr = `${f.name} could not be read as an image.`;
    }
  }

  // The drawing, ICO writer, previews and download load after the page: the result is drawn on the
  // client anyway, so the prerendered page shows the same "Drawing…" card either way.
  let Result = $state.raw<Component<ComponentProps<typeof ResultView>> | null>(null);
  let failed = $state('');
  onMount(() => { import('./Result.svelte').then((m) => (Result = m.default)).catch(() => (failed = 'Part of this tool failed to load. Reload the page and try again.')); });
  const what = $derived(kind === 'ico' ? 'an .ico file' : kind === 'app' ? 'iOS and Android app icons' : 'a favicon package');
  const idle = $derived(mode === 'image' && !src ? `Choose an image to make ${what}. It is drawn in this tab; nothing is uploaded.` : 'Drawing…');

  const shapes = [{ value: 'square', label: 'Square' }, { value: 'rounded', label: 'Rounded' }, { value: 'circle', label: 'Circle' }];
  const colour = 'h-11 w-full rounded-sm border border-line-strong bg-surface p-1 cursor-pointer';

  function toggleSize(v: string, on: boolean) {
    s.sizes = on ? [...new Set([...s.sizes, v])] : s.sizes.filter((x) => x !== v);
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    {#if kind === ''}<Tabs id="favsrc" label="Source" bind:value={s.source} options={[{ value: 'text', label: 'Text or emoji' }, { value: 'image', label: 'Image' }]} />{/if}
    <div class="card p-5 grid gap-4" role={kind === '' ? 'tabpanel' : undefined} id={kind === '' ? 'favsrc-panel' : undefined} aria-labelledby={kind === '' ? `favsrc-${s.source}` : undefined}>
      {#if mode === 'text'}
        <TextField label="Text" bind:value={s.text} hint="One to three letters or an emoji read best at 16 px." />
        <div class="grid grid-cols-2 gap-4">
          <label class="block"><span class="label">Text colour</span><input type="color" bind:value={s.fg} class={colour} /></label>
          <label class="block"><span class="label">Background</span><input type="color" bind:value={s.bg} class={colour} /></label>
        </div>
        <Select label="Weight" bind:value={s.weight} options={[{ value: '400', label: 'Regular' }, { value: '600', label: 'Semibold' }, { value: '700', label: 'Bold' }, { value: '800', label: 'Extra bold' }]} />
      {:else}
        <FileDrop label="Image" accept="image/*" onfiles={open} compact={!!src} hint="PNG, JPG, WebP or SVG. Square, 512 px or larger works best." />
        {#if loadErr}<p class="hint-error" role="status">{loadErr}</p>{/if}
        {#if src}
          <p class="text-sm break-all">{src.name} <span class="text-fg-3">· {src.w} × {src.h}</span></p>
        {/if}
        <NumberInput label="Padding" bind:value={s.pad} suffix="%" min={0} max={40} hint="Space around the image on each side." />
        <Toggle label="Fill background" bind:checked={s.fill} hint={kind === 'app' ? 'iOS shows transparent areas as black, so keep this on.' : 'Off keeps transparency.'} />
        {#if s.fill}<label class="block"><span class="label">Background colour</span><input type="color" bind:value={s.fillColor} class={colour} /></label>{/if}
      {/if}
      {#if kind !== 'app'}<Segmented label="Shape" bind:value={s.shape} options={shapes} />{/if}
      {#if kind === 'ico'}
        <fieldset>
          <legend class="label">Sizes in the .ico</legend>
          <div class="flex flex-wrap gap-x-4 gap-y-1">
            {#each ICO_SIZES as z (z)}
              <label class="inline-flex items-center gap-2 min-h-11 text-sm cursor-pointer">
                <input type="checkbox" class="size-4 accent-primary" checked={s.sizes.includes(String(z))} onchange={(e) => toggleSize(String(z), e.currentTarget.checked)} />{z} px
              </label>
            {/each}
          </div>
        </fieldset>
      {/if}
      {#if kind === '' || kind === 'text'}<TextField label="Site name" bind:value={s.name} hint="Used in site.webmanifest." />{/if}
    </div>
  </div>

  {#if Result}
    <Result {s} {kind} {mode} {src} {idle} />
  {:else}
    <div class="grid gap-4 min-w-0">
      <div class="card p-5 text-fg-2" role="status">{failed || idle}</div>
    </div>
  {/if}
</div>
