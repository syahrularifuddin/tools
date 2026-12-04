<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import ColorField from '../../components/ColorInput.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iDownload, iX } from '../../lib/icons';
  import { LOOKS } from './looks';
  import { SIZES, sizeFor } from './sizes';

  let { slug, size: preset = 'og' }: { slug: string; size?: string } = $props();
  const s = toolState(slug, {
    size: preset, w: '1200', h: '630',
    title: 'Your headline goes here', subtitle: 'One short line that tells people why it is worth a click.', footer: 'example.com',
    bgType: 'gradient', bg1: LOOKS[0].bg1, bg2: LOOKS[0].bg2, fg: LOOKS[0].fg, accent: LOOKS[0].accent, angle: '135',
    align: 'left', font: 'sans', textScale: '100', padding: '8', bar: true, overlay: '45', format: 'png',
  });

  let photo = $state<{ bmp: ImageBitmap; name: string } | null>(null);
  let photoError = $state('');
  async function openPhoto(files: File[]) {
    photoError = '';
    try { const { loadBitmap } = draw ?? await import('./draw'); photo?.bmp.close(); photo = { bmp: await loadBitmap(files[0]), name: files[0].name }; }
    catch { photo = null; photoError = 'That file could not be read as an image.'; }
  }

  const dims = $derived(sizeFor(s.size, parseNum(s.w), parseNum(s.h)));
  const error = $derived('error' in dims ? dims.error : '');
  const look = $derived(LOOKS.find((l) => l.bg1 === s.bg1 && l.bg2 === s.bg2 && l.fg === s.fg && l.accent === s.accent)?.id ?? '');
  const fileName = $derived(`${'file' in dims ? dims.file : 'social-image'}.${s.format === 'jpeg' ? 'jpg' : 'png'}`);

  let canvas = $state<HTMLCanvasElement>();
  let out = $state<Blob | null>(null);
  let outError = $state('');

  // The layout, drawing and image helpers load after the page (the canvas is blank until then anyway).
  let draw = $state.raw<typeof import('./draw') | null>(null);
  onMount(() => { import('./draw').then((m) => (draw = m)).catch(() => (outError = 'Part of this tool failed to load. Reload the page and try again.')); });

  $effect(() => {
    const d = draw;
    if (!canvas || error || 'error' in dims || !d) { out = null; return; }
    d.drawSocial(canvas, dims, s, photo?.bmp ?? null);
    const c = canvas, type = s.format === 'jpeg' ? 'image/jpeg' : 'image/png';
    out = null; outError = '';
    const t = setTimeout(() => d.canvasToBlob(c, type, 0.92).then((b) => (out = b)).catch((e: Error) => (outError = e.message)), 250);
    return () => clearTimeout(t);
  });

  const useLook = (l: (typeof LOOKS)[number]) => Object.assign(s, { bg1: l.bg1, bg2: l.bg2, fg: l.fg, accent: l.accent });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <Select label="Size" bind:value={s.size} options={SIZES.map((p) => ({ value: p.id, label: p.id === 'custom' ? p.label : `${p.label} · ${p.w} × ${p.h}` }))} />
      {#if s.size === 'custom'}
        <div class="grid grid-cols-2 gap-3">
          <NumberInput label="Width" bind:value={s.w} suffix="px" integer min={16} max={4096} />
          <NumberInput label="Height" bind:value={s.h} suffix="px" integer min={16} max={4096} />
        </div>
      {/if}
      <TextField label="Title" bind:value={s.title} rows={2} />
      <TextField label="Subtitle" bind:value={s.subtitle} rows={2} />
      <TextField label="Footer" bind:value={s.footer} hint="Your site, handle or a date. Leave empty to hide." />
    </div>

    <details class="card" open>
      <summary class="flex items-center px-5 min-h-12 font-semibold text-sm cursor-pointer">Style</summary>
      <div class="px-5 pb-5 grid gap-4">
        <div>
          <p class="label" id="looks-label">Look</p>
          <div class="flex flex-wrap gap-2" role="group" aria-labelledby="looks-label">
            {#each LOOKS as l (l.id)}
              <button type="button" class="btn btn-sm btn-ghost !px-2 gap-2 {look === l.id ? 'ring-2 ring-primary' : ''}" aria-pressed={look === l.id} onclick={() => useLook(l)}>
                <span class="size-5 rounded-full border border-line" style="background: linear-gradient(135deg, {l.bg1}, {l.bg2})" aria-hidden="true"></span>{l.label}
              </button>
            {/each}
          </div>
        </div>
        <Segmented label="Background" bind:value={s.bgType} options={[{ value: 'gradient', label: 'Linear' }, { value: 'radial', label: 'Radial' }, { value: 'solid', label: 'Solid' }]} />
        <div class="grid sm:grid-cols-2 gap-3">
          <ColorField label={s.bgType === 'solid' ? 'Background colour' : 'Colour 1'} bind:value={s.bg1} />
          {#if s.bgType !== 'solid'}<ColorField label="Colour 2" bind:value={s.bg2} />{/if}
          <ColorField label="Text colour" bind:value={s.fg} />
          <ColorField label="Accent colour" bind:value={s.accent} />
        </div>
        {#if s.bgType === 'gradient'}<NumberInput label="Gradient angle" bind:value={s.angle} suffix="°" min={0} max={360} />{/if}
        <div class="grid grid-cols-2 gap-3">
          <Select label="Font" bind:value={s.font} options={[{ value: 'sans', label: 'Sans serif' }, { value: 'serif', label: 'Serif' }, { value: 'rounded', label: 'Rounded' }, { value: 'mono', label: 'Monospace' }]} />
          <Segmented label="Alignment" bind:value={s.align} options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Centre' }]} />
          <NumberInput label="Text size" bind:value={s.textScale} suffix="%" min={30} max={200} hint="Long text shrinks to fit." />
          <NumberInput label="Padding" bind:value={s.padding} suffix="%" min={0} max={30} />
        </div>
        <Toggle label="Accent bar above the title" bind:checked={s.bar} />
        <FileDrop label="Background photo" accept="image/*" compact onfiles={openPhoto} hint="Optional. Cropped to fill the image." />
        {#if photoError}<p class="hint-error" role="status">{photoError}</p>{/if}
        {#if photo}
          <div class="flex items-center gap-3">
            <p class="text-sm flex-1 min-w-0 break-all">{photo.name}</p>
            <button type="button" class="btn btn-ghost btn-sm" onclick={() => { photo?.bmp.close(); photo = null; }}><span class="text-[15px] flex">{@html iX}</span>Remove photo</button>
          </div>
          <NumberInput label="Darken photo" bind:value={s.overlay} suffix="%" min={0} max={90} hint="Keeps text readable on busy photos." />
        {/if}
      </div>
    </details>
  </div>

  <div class="grid gap-4 min-w-0 lg:sticky lg:top-20">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
    <div class="card p-3 {error ? 'hidden' : ''}">
      <canvas bind:this={canvas} class="block mx-auto max-w-full max-h-[70vh] w-auto h-auto rounded-md" role="img" aria-label="Preview of the image: {s.title}"></canvas>
    </div>
    {#if !error && 'w' in dims}
      <ResultCard tone="primary" label={fileName} value={out && draw ? draw.fmtBytes(out.size) : outError || 'Rendering…'} copy={null}
        sub="{dims.w} × {dims.h} px{dims.safe ? ` · text kept inside the ${dims.safe.w} × ${dims.safe.h} safe area` : ''}">
        <div class="flex flex-wrap items-center gap-3 mt-3">
          <button type="button" class="btn btn-primary" disabled={!out} onclick={() => out && draw?.downloadFiles([{ name: fileName, data: out }])}>
            <span class="text-[18px] flex">{@html iDownload}</span>Download
          </button>
          <Segmented label="Format" hideLabel bind:value={s.format} options={[{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }]} />
        </div>
      </ResultCard>
    {/if}
  </div>
</div>
