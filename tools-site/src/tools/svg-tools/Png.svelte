<script lang="ts">
  // PNG panel: draws the SVG at the chosen size on a canvas and offers the PNG. Loaded when the panel is shown.
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { setLocalSrc } from '../../lib/media';
  import { baseName, canvasToBlob, fmtBytes, makeCanvas } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { fmt, parseNum } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { pngSize, svgDataUrl, withSize, type Node } from './logic';

  let { nodes, size, fileName, s, checker }: {
    nodes: Node[]; size: { w: number; h: number }; fileName: string; checker: string;
    s: { scale: string; width: string; pngBg: string; pngColor: string };
  } = $props();
  const base = $derived(fileName ? baseName(fileName) : 'image');
  const dims = (w: number, h: number) => `${fmt(w, { max: 2 })} × ${fmt(h, { max: 2 })}`;

  function loadImg(url: string): Promise<HTMLImageElement> {
    const img = document.createElement('img');
    return new Promise((resolve, reject) => {
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('unreadable'));
      setLocalSrc(img, url);
    });
  }

  const target = $derived(pngSize(size, s.scale === 'width' ? null : Number(s.scale), s.scale === 'width' ? parseNum(s.width) : null));
  let png = $state<{ blob: Blob; url: string; w: number; h: number } | null>(null);
  let pngError = $state('');
  let pngImg = $state<HTMLImageElement | null>(null);
  $effect(() => { if (pngImg) setLocalSrc(pngImg, png?.url || null); });
  $effect(() => {
    png = null; pngError = '';
    if ('error' in target) { pngError = target.error; return; }
    const { w, h } = target;
    const svgText = withSize(nodes, w, h);
    const fill = s.pngBg === 'colour' ? s.pngColor : '';
    let live = true;
    (async () => {
      const img = await loadImg(svgDataUrl(svgText));
      const { canvas, ctx } = makeCanvas(w, h);
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(0, 0, w, h); }
      ctx.drawImage(img, 0, 0, w, h);
      const blob = await canvasToBlob(canvas, 'image/png');
      if (live) png = { blob, url: canvas.toDataURL('image/png'), w, h };
    })().catch(() => { if (live) pngError = 'Your browser could not draw this SVG. It may use features that images can’t, such as foreignObject.'; });
    return () => { live = false; };
  });
  const pngName = $derived(`${base}.png`);
</script>

<div class="grid gap-4 min-w-0">
  <div class="card p-5 grid gap-4 sm:grid-cols-2 items-start">
    <Select label="Size" bind:value={s.scale} options={[...['1', '2', '3', '4'].map((v) => ({ value: v, label: `${v}× (${dims(size.w * Number(v), size.h * Number(v))})` })), { value: 'width', label: 'Set a width' }]} />
    {#if s.scale === 'width'}<NumberInput label="Width" bind:value={s.width} suffix="px" min={1} max={16384} integer />{/if}
    <Segmented label="PNG background" bind:value={s.pngBg} options={[{ value: 'transparent', label: 'Transparent' }, { value: 'colour', label: 'Colour' }]} />
    {#if s.pngBg === 'colour'}
      <label class="block"><span class="label">Background colour</span><input type="color" bind:value={s.pngColor} class="h-11 w-full rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" /></label>
    {/if}
  </div>
  {#if pngError}
    <div class="card p-5 text-fg-2" role="status">{pngError}</div>
  {:else}
    <ResultCard tone="primary" label={pngName} value={png ? `${dims(png.w, png.h)} px` : 'Drawing…'} copy={null} sub={png ? fmtBytes(png.blob.size) : ''}>
      <button type="button" class="btn btn-primary mt-3" disabled={!png} onclick={() => png && downloadBlob(png.blob, pngName)}><span class="text-[18px] flex">{@html iDownload}</span>Download PNG</button>
    </ResultCard>
    {#if png}
      <div class="card p-3 grid place-items-center min-h-32" style:background={checker}>
        <img bind:this={pngImg} alt="PNG preview" class="max-w-full max-h-[28rem] h-auto" />
      </div>
    {/if}
  {/if}
</div>
