<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import ColorInput from '../../components/ColorInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtPercent } from '../../lib/num';
  import { latestWorker } from '../../lib/worker';
  import { iDownload } from '../../lib/icons';
  import { hexToRgb, rgbToHex, validateSize, type Mode, type Opts, type Result, type RGB } from './logic';

  let { slug, mode = 'flood' }: { slug: string; mode?: Mode } = $props();
  // svelte-ignore state_referenced_locally
  const m = mode;
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, {
    color: m === 'white' ? '#ffffff' : m === 'chroma' ? '#00b140' : '',
    tolerance: m === 'chroma' ? '22' : m === 'white' ? '8' : '12',
    feather: m === 'chroma' ? '8' : '6',
    contiguous: true, spill: true,
    threshold: '180', softness: '30', ink: 'original', crop: true,
  });

  type Req = { px: Uint8ClampedArray; w: number; h: number; opts: Opts };
  const run = latestWorker<Req, Result>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

  let file = $state<File | null>(null);
  let src = $state.raw<{ px: Uint8ClampedArray; w: number; h: number } | null>(null);
  let out = $state.raw<{ blob: Blob; img: ImageData; w: number; h: number; transparent: number } | null>(null);
  let error = $state('');
  let busy = $state(false);

  // File helpers load with the first image, keeping them off the first page load.
  let F = $state.raw<typeof import('../../lib/files') | null>(null);

  // Bumped by every new file (opening) and every new job (gen); a result whose number is no longer
  // current is dropped, so a slow image A never shows up under image B's name.
  let opening = 0, gen = 0;
  async function open(files: File[]) {
    const f = files[0], my = ++opening;
    gen++; error = ''; out = null; src = null;
    try {
      F ??= await import('../../lib/files');
      const { loadBitmap, makeCanvas } = F;
      if (my !== opening) return;
      file = f;
      const bmp = await loadBitmap(f);
      if (my !== opening) { bmp.close(); return; }
      const bad = validateSize(bmp.width, bmp.height);
      if (bad) { bmp.close(); error = bad; return; }
      const { ctx } = makeCanvas(bmp.width, bmp.height);
      ctx.drawImage(bmp, 0, 0);
      src = { px: ctx.getImageData(0, 0, bmp.width, bmp.height).data, w: bmp.width, h: bmp.height };
      bmp.close();
    } catch {
      if (my === opening) error = 'This file could not be read as an image. Try a PNG, JPEG or WebP.';
    }
  }

  const pixelAt = (x: number, y: number): RGB => {
    const p = (y * src!.w + x) * 4;
    return [src!.px[p], src!.px[p + 1], src!.px[p + 2]];
  };
  const corner = $derived(src ? rgbToHex(pixelAt(0, 0)) : '#ffffff');
  const shown = $derived(s.color || corner);
  const num = (v: string, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number(v) || 0));

  const opts = $derived<Opts>({
    mode: m, color: hexToRgb(shown) ?? [255, 255, 255],
    tolerance: num(s.tolerance, 0, 100), feather: num(s.feather, 0, 100), contiguous: s.contiguous, spill: s.spill,
    threshold: num(s.threshold, 0, 255), softness: num(s.softness, 0, 255), ink: s.ink as Opts['ink'], crop: s.crop,
  });

  $effect(() => {
    const files = F;
    const my = ++gen;
    if (!src || !files) { busy = false; return; }
    const req = { ...src, opts };
    busy = true;
    run(req).then(async (r) => {
      if (my !== gen) return;
      const img = new ImageData(r.data as Uint8ClampedArray<ArrayBuffer>, r.width, r.height);
      const { canvas, ctx } = files.makeCanvas(r.width, r.height);
      ctx.putImageData(img, 0, 0);
      const blob = await files.canvasToBlob(canvas);
      if (my !== gen) return;
      out = { blob, img, w: r.width, h: r.height, transparent: r.transparent };
      busy = false;
    }).catch((e: Error) => { if (my === gen && e.message !== 'superseded') { busy = false; error = 'Processing failed. Try a smaller image.'; } });
  });

  const outName = $derived(file && F ? `${F.baseName(file.name)}-${m === 'signature' ? 'signature' : 'transparent'}.png` : '');

  // Previews are drawn on canvases from the pixels in memory (no object URLs needed).
  // (bind:this + $effect, not a use: action: actions add runtime to the shared core chunk on every page.)
  const paint = (node: HTMLCanvasElement | null, d: ImageData | null | undefined) => {
    if (!node || !d) return;
    node.width = d.width; node.height = d.height; node.getContext('2d')!.putImageData(d, 0, 0);
  };
  const srcImg = $derived(src ? new ImageData(src.px as Uint8ClampedArray<ArrayBuffer>, src.w, src.h) : null);
  let srcView = $state<HTMLCanvasElement | null>(null);
  let outView = $state<HTMLCanvasElement | null>(null);
  $effect(() => paint(srcView, srcImg));
  $effect(() => paint(outView, out?.img));

  // Clicking the original picks the background colour under the pointer (keyboard: the corner colour).
  function pick(e: MouseEvent) {
    if (!src) return;
    const img = (e.currentTarget as HTMLElement).querySelector('canvas')!.getBoundingClientRect();
    const x = Math.min(src.w - 1, Math.max(0, Math.floor(((e.clientX - img.left) / img.width) * src.w)));
    const y = Math.min(src.h - 1, Math.max(0, Math.floor(((e.clientY - img.top) / img.height) * src.h)));
    s.color = rgbToHex(e.detail === 0 ? pixelAt(0, 0) : pixelAt(x, y));
  }

  const intro = {
    flood: 'Open an image with a plain background. The colour in the top-left corner is removed by default; click the original to pick another.',
    white: 'Open a product shot, logo or scan on white. The white around it becomes transparent.',
    chroma: 'Open a frame shot against a green (or blue) screen. The screen colour is keyed out and green fringes are toned down.',
    signature: 'Open a photo or scan of a signature on paper. Dark ink is kept, the paper becomes transparent.',
  }[m];
  const picks = m === 'flood' || m === 'chroma';
</script>

{#snippet range(label: string, key: 'tolerance' | 'feather' | 'threshold' | 'softness', max: number, hint: string)}
  <label class="block">
    <span class="label flex justify-between"><span>{label}</span><span class="tabular text-fg-2">{s[key]}</span></span>
    <input type="range" min="0" {max} step="1" bind:value={s[key]} class="w-full accent-[var(--color-primary)] h-11" />
    <span class="hint">{hint}</span>
  </label>
{/snippet}

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="Image" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" onfiles={open} hint="PNG, JPEG, WebP, GIF or BMP, up to 50 megapixels" />
    {#if m === 'signature'}
      {@render range('Paper threshold', 'threshold', 255, 'Pixels brighter than this become transparent. Lower it if paper texture remains.')}
      {@render range('Edge softness', 'softness', 128, 'Smooths the ink edge.')}
      <Segmented label="Ink colour" bind:value={s.ink} options={[{ value: 'original', label: 'Original' }, { value: 'black', label: 'Black' }, { value: 'blue', label: 'Blue' }]} />
      <Toggle label="Crop to signature" bind:checked={s.crop} hint="Trims empty paper, leaving a small margin." />
    {:else}
      <div class="flex items-end gap-3">
        <ColorInput label={m === 'chroma' ? 'Key colour' : 'Background colour'} bind:value={() => shown, (v) => (s.color = v)} />
        {#if m === 'flood' && s.color}<button type="button" class="btn btn-ghost btn-sm mb-1" onclick={() => (s.color = '')}>Use corner colour</button>{/if}
      </div>
      {@render range('Tolerance', 'tolerance', 100, 'How different a pixel may be and still count as background.')}
      {@render range('Feather', 'feather', 50, 'Softens the edge so it blends on any background.')}
      {#if m === 'chroma'}
        <Toggle label="Reduce colour spill" bind:checked={s.spill} hint="Removes the key colour's tint from hair and edges." />
      {:else}
        <Toggle label="Only background touching the edges" bind:checked={s.contiguous} hint="Off removes every matching pixel, including holes inside the subject." />
      {/if}
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if !file}
      <div class="card p-5 text-fg-2">{intro} Everything runs in this tab; the image is never uploaded.</div>
    {:else}
      <ResultCard tone="primary" label={outName} value={out && F ? F.fmtBytes(out.blob.size) : 'Working…'} copy={null}
        sub={out && src ? `${fmtPercent(out.transparent / (out.w * out.h), 1)} transparent · ${out.w} × ${out.h} px` : ''}>
        <button type="button" class="btn btn-primary mt-3" disabled={!out || busy} onclick={() => out && F?.downloadFiles([{ name: outName, data: out.blob }])}>
          <span class="text-[18px] flex">{@html iDownload}</span>Download PNG
        </button>
      </ResultCard>
      <div class="grid gap-4 sm:grid-cols-2">
        <figure class="card p-3 grid gap-2 min-w-0">
          {#if srcImg && picks}
            <button type="button" class="block rounded-md overflow-hidden cursor-crosshair" onclick={pick} aria-label="Pick the background colour from the original (Enter picks the corner)">
              <canvas bind:this={srcView} class="block w-full h-auto" aria-hidden="true"></canvas>
            </button>
          {:else if srcImg}
            <div role="img" aria-label="Original image" class="rounded-md overflow-hidden"><canvas bind:this={srcView} class="block w-full h-auto" aria-hidden="true"></canvas></div>
          {/if}
          <figcaption class="text-xs text-fg-3">Original{picks ? ' · click to pick a colour' : ''}</figcaption>
        </figure>
        <figure class="card p-3 grid gap-2 min-w-0">
          <div class="rounded-md overflow-hidden bg-[repeating-conic-gradient(var(--color-line)_0_25%,var(--color-surface)_0_50%)] bg-[length:16px_16px] {busy ? 'opacity-60' : ''}">
            {#if out}<div role="img" aria-label="Result with transparent background"><canvas bind:this={outView} class="block w-full h-auto" aria-hidden="true"></canvas></div>{:else}<div class="aspect-video"></div>{/if}
          </div>
          <figcaption class="text-xs text-fg-3">Result (checkerboard = transparent)</figcaption>
        </figure>
      </div>
    {/if}
  </div>
</div>
