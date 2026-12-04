<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import TextField from '../../components/TextField.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import Range from '../image-convert/Range.svelte';
  import Preview from '../image-convert/Preview.svelte';
  import { baseName } from '../../lib/files';
  import { downloadText } from '../../lib/download';
  import { fmtPercent } from '../../lib/num';
  import { openImage } from '../image-convert/image';
  import { ACCEPT } from '../image-convert/formats';
  import { readPixels, previewSize, errText } from '../image-effects/canvas';
  import { luma } from '../image-effects/ops';
  import { toHex, rgbString, hslString } from '../color-tools/logic';
  import { kmeans, opaquePixels, paletteCode, type CodeFormat } from './logic';

  let { s, initial = [] }: { s: { count: number; sort: string; format: string; name: string }; initial?: File[] } = $props();

  let file = $state<File | null>(null);
  let px = $state.raw<Float32Array | null>(null);
  let error = $state('');

  async function open(files: File[]) {
    const f = files[0];
    file = f; px = null; error = '';
    try {
      const src = await openImage(f);
      try {
        if (file !== f) return;
        // ~25,000 pixels are plenty to find the main colours and keep clustering instant.
        const p = previewSize(src.width, src.height, 160);
        px = opaquePixels(readPixels(src, p.w, p.h));
        if (!px.length) error = 'This image is fully transparent, so it has no colours to extract.';
      } finally { src.close(); }
    } catch (e) { if (file === f) error = errText(e, 'This image could not be opened.'); }
  }
  // svelte-ignore state_referenced_locally
  if (initial.length) open(initial);

  const swatches = $derived.by(() => {
    if (!px?.length) return [];
    const list = kmeans(px, Number(s.count)).map((w) => {
      const c = { r: w.rgb[0], g: w.rgb[1], b: w.rgb[2], a: 1 };
      return { ...w, hex: toHex(c), rgb: rgbString(c), hsl: hslString(c), l: luma(...w.rgb) };
    });
    return s.sort === 'light' ? list.sort((a, b) => b.l - a.l) : list;
  });
  const code = $derived(paletteCode(swatches.map((w) => w.hex), s.format as CodeFormat, s.name));
  const ext: Record<string, string> = { css: 'css', scss: 'scss', tailwind: 'css', json: 'json', hex: 'txt' };
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Image" accept={ACCEPT} onfiles={open} compact={!!file} hint="A photo, logo, screenshot or artwork." />
    {#if file && !error}
      <div class="card p-3 rounded-md grid place-items-center bg-subtle">
        <Preview blob={file} label="The image: {file.name}" class="max-h-72 max-w-full w-auto h-auto" />
      </div>
    {/if}
    <div class="card p-5 grid gap-4">
      <Range label="Colours" bind:value={s.count} min={2} max={12} />
      <Segmented label="Order" bind:value={s.sort} options={[{ value: 'share', label: 'Most used first' }, { value: 'light', label: 'Light to dark' }]} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !swatches.length}
      <div class="card p-5 text-fg-2" role="status">Reading colours…</div>
    {:else}
      <div class="card p-4 grid gap-4" aria-live="polite">
        <div class="flex h-14 rounded-md overflow-hidden border border-line" aria-hidden="true">
          {#each swatches as w, i (i)}<span style="background:{w.hex};flex:{Math.max(w.share, 0.02)}"></span>{/each}
        </div>
        <p class="text-sm text-fg-2">{swatches.length} {swatches.length === 1 ? 'colour' : 'colours'} found</p>
        <ul class="grid gap-2">
          {#each swatches as w, i (i)}
            <li class="flex items-center gap-3 min-w-0">
              <span class="size-10 shrink-0 rounded-md border border-line" style="background:{w.hex}" aria-hidden="true"></span>
              <span class="grid min-w-0 flex-1">
                <span class="font-semibold tabular">{w.hex}</span>
                <span class="text-[12px] text-fg-3 tabular truncate">{w.rgb} · {w.hsl}</span>
              </span>
              <span class="text-sm tabular text-fg-2 shrink-0">{fmtPercent(w.share, 1)}</span>
              <CopyButton text={w.hex} label="Copy {w.hex}" iconOnly />
            </li>
          {/each}
        </ul>
      </div>
      <div class="card p-4 grid gap-3">
        <div class="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Segmented label="Code" bind:value={s.format} options={[{ value: 'css', label: 'CSS' }, { value: 'scss', label: 'SCSS' }, { value: 'tailwind', label: 'Tailwind' }, { value: 'json', label: 'JSON' }, { value: 'hex', label: 'HEX' }]} />
          {#if s.format !== 'json' && s.format !== 'hex'}<TextField label="Variable name" bind:value={s.name} placeholder="color" />{/if}
        </div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
        <pre class="rounded-md bg-subtle p-3 text-[13px] overflow-auto max-h-72" tabindex="0">{code}</pre>
        <div class="flex flex-wrap gap-2">
          <CopyButton text={code} label="Copy code" />
          <button type="button" class="btn btn-ghost" onclick={() => file && downloadText(code, `${baseName(file.name)}-palette.${ext[s.format] ?? 'txt'}`)}>Save file</button>
        </div>
      </div>
    {/if}
  </div>
</div>
