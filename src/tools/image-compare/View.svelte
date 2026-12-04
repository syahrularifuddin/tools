<script lang="ts">
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import Range from '../image-convert/Range.svelte';
  import { canvasToBlob, makeCanvas, baseName } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { fmt, fmtInt, fmtPercent } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { openImage } from '../image-convert/image';
  import Pixels from '../image-effects/Pixels.svelte';
  import { readPixels, pixelWorker, toImageData, errText } from '../image-effects/canvas';
  import type { Img } from '../image-effects/ops';
  import { compareSize, type Diff } from './logic';

  let { a, b, s }: { a: File | null; b: File | null; s: { mode: string; tolerance: number } } = $props();

  const run = pixelWorker<Diff>();
  let pa = $state.raw<Img | null>(null);
  let pb = $state.raw<Img | null>(null);
  let sizes = $state<{ a: string; b: string } | null>(null);
  let diff = $state.raw<Diff | null>(null);
  let error = $state('');
  let pos = $state(50);
  let stage = $state<HTMLDivElement>();

  // Decode both and draw them at the same (capped) size.
  $effect(() => {
    const fa = a, fb = b;
    pa = pb = null; diff = null; error = ''; sizes = null;
    if (!fa || !fb) return;
    let live = true;
    (async () => {
      const got = await Promise.allSettled([openImage(fa), openImage(fb)]);
      const bad = got.find((g) => g.status === 'rejected');
      if (bad) { for (const g of got) if (g.status === 'fulfilled') g.value.close(); throw bad.reason; }
      const [sa, sb] = got.map((g) => (g as PromiseFulfilledResult<Awaited<ReturnType<typeof openImage>>>).value);
      try {
        if (!live) return;
        const { w, h } = compareSize(sa.width, sa.height);
        pa = readPixels(sa, w, h);
        pb = readPixels(sb, w, h);
        sizes = { a: `${sa.width} × ${sa.height}`, b: `${sb.width} × ${sb.height}` };
      } finally { sa.close(); sb.close(); }
    })().catch((e) => { if (live) error = errText(e, 'One of the images could not be opened.'); });
    return () => { live = false; };
  });

  $effect(() => {
    const x = pa, y = pb, tolerance = Number(s.tolerance);
    if (!x || !y) return;
    run({ kind: 'diff', a: x, b: y, tolerance }).then((d) => (diff = d), (e: Error) => {
      if (e.message !== 'superseded') error = 'Comparing failed. Try smaller images.';
    });
  });

  function slide(e: PointerEvent) {
    if (e.type === 'pointerdown') stage?.setPointerCapture(e.pointerId);
    else if (!stage?.hasPointerCapture(e.pointerId)) return;
    const r = stage!.getBoundingClientRect();
    pos = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
  }

  async function saveDiff() {
    if (!diff || !a) return;
    const { canvas, ctx } = makeCanvas(diff.img.width, diff.img.height);
    ctx.putImageData(toImageData(diff.img), 0, 0);
    downloadBlob(await canvasToBlob(canvas), `${baseName(a.name)}-difference.png`);
    canvas.width = 0;
  }
  const db = (v: number) => (Number.isFinite(v) ? `${fmt(v, { max: 1 })} dB` : '∞ (identical)');
</script>

<div class="grid gap-4">
  {#if error}
    <div class="card p-5 text-fg-2" role="status">{error}</div>
  {:else if !a || !b}
    <div class="card p-5 text-fg-2" role="status">Now choose the {a ? 'second' : 'first'} image.</div>
  {:else if !pa || !pb}
    <div class="card p-5 text-fg-2" role="status">Opening…</div>
  {:else}
    <div class="grid gap-3 grid-cols-2 lg:grid-cols-4" aria-live="polite">
      {#if diff}
        <ResultCard tone="primary" size="sm" label="Similarity" value={fmtPercent(diff.similarity, 2)} copy={null} />
        <ResultCard size="sm" label="Changed pixels" value={fmtPercent(diff.changed / diff.total, 2)} sub="{fmtInt(diff.changed)} of {fmtInt(diff.total)}" copy={null} />
        <ResultCard size="sm" label="PSNR" value={db(diff.psnr)} copy={null} />
        <ResultCard size="sm" label="Mean difference" value="{fmt(diff.mae, { max: 2 })} / 255" copy={null} />
      {:else}
        <p class="text-fg-2 col-span-full" role="status">Comparing…</p>
      {/if}
    </div>
    {#if sizes && sizes.a !== sizes.b}
      <p class="text-[13px] text-warn">The images have different sizes ({sizes.a} and {sizes.b}); the second was stretched to the first for comparing.</p>
    {/if}

    <div class="card p-5 grid gap-4 sm:grid-cols-2 sm:items-end">
      <Segmented label="View" bind:value={s.mode} options={[{ value: 'slider', label: 'Slider' }, { value: 'side', label: 'Side by side' }, { value: 'diff', label: 'Difference' }]} />
      <Range label="Tolerance" bind:value={s.tolerance} min={0} max={128} hint="Channel differences up to this are not counted as changes." />
    </div>

    <div class="card p-3 grid gap-3 min-w-0">
      {#if s.mode === 'slider'}
        <div bind:this={stage} class="relative select-none touch-none cursor-ew-resize justify-self-center max-w-full" style="width:min(100%, calc(70vh * {pa.width / pa.height}))"
          role="presentation" onpointerdown={slide} onpointermove={slide}>
          <Pixels img={pb} class="block w-full h-auto" />
          <Pixels img={pa} class="absolute inset-0 block w-full h-auto" style="clip-path:inset(0 {100 - pos}% 0 0)" />
          <div class="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.5)]" style="left:{pos}%" aria-hidden="true"></div>
        </div>
        <Range label="Divider position" bind:value={pos} min={0} max={100} suffix=" %" hint="Left of the divider: first image. Right: second image." />
      {:else if s.mode === 'side'}
        <div class="grid gap-3 sm:grid-cols-2">
          <figure class="grid gap-1 min-w-0"><div role="img" aria-label="First image"><Pixels img={pa} class="block w-full h-auto" /></div><figcaption class="text-xs text-fg-3 break-all">First · {a.name}</figcaption></figure>
          <figure class="grid gap-1 min-w-0"><div role="img" aria-label="Second image"><Pixels img={pb} class="block w-full h-auto" /></div><figcaption class="text-xs text-fg-3 break-all">Second · {b.name}</figcaption></figure>
        </div>
      {:else if diff}
        <div role="img" aria-label="Difference map: changed pixels in red" class="justify-self-center max-w-full" style="width:min(100%, calc(70vh * {pa.width / pa.height}))">
          <Pixels img={diff.img} class="block w-full h-auto" />
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs text-fg-3">Red: changed beyond the tolerance. Grey: unchanged.</p>
          <button type="button" class="btn btn-secondary btn-sm" onclick={saveDiff}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download difference PNG</button>
        </div>
      {/if}
    </div>
  {/if}
</div>
