<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import ColorField from '../social-image-maker/ColorInput.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { fmtBytes, canvasToBlob } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { validate, label, fontSize, toSvg, fileName, FONT } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { w: '1200', h: '630', bg: '#d9dde3', fg: '#4b5563', text: '', format: 'png' });

  const COMMON = [[150, 150], [300, 250], [728, 90], [1080, 1080], [1200, 630], [1920, 1080]];
  const w = $derived(parseNum(s.w)), h = $derived(parseNum(s.h));
  const error = $derived(validate(w, h));
  const ext = $derived(s.format === 'jpeg' ? 'jpg' : s.format);
  const name = $derived(error ? '' : fileName(w, h, ext));

  let canvas = $state<HTMLCanvasElement>();
  let out = $state<Blob | null>(null);
  let outError = $state('');

  $effect(() => {
    if (!canvas || error) { out = null; return; }
    const c = canvas, p = { w, h, bg: s.bg, fg: s.fg, text: s.text }, fmt = s.format;
    c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = p.bg; ctx.fillRect(0, 0, w, h);
    const text = label(p), size = fontSize(w, h, text), lines = text.split('\n'), lh = size * 1.2;
    ctx.fillStyle = p.fg; ctx.font = `600 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 - ((lines.length - 1) * lh) / 2 + i * lh));
    out = null; outError = '';
    const t = setTimeout(() => {
      if (fmt === 'svg') { out = new Blob([toSvg(p)], { type: 'image/svg+xml' }); return; }
      canvasToBlob(c, `image/${fmt}`, 0.9).then((b) => (out = b)).catch((e: Error) => (outError = e.message));
    }, 200);
    return () => clearTimeout(t);
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Width" bind:value={s.w} suffix="px" integer min={1} max={8192} />
      <NumberInput label="Height" bind:value={s.h} suffix="px" integer min={1} max={8192} />
    </div>
    <div class="flex flex-wrap gap-2" role="group" aria-label="Common sizes">
      {#each COMMON as [cw, ch] (`${cw}x${ch}`)}
        <button type="button" class="chip" aria-pressed={w === cw && h === ch} onclick={() => { s.w = String(cw); s.h = String(ch); }}>{cw} × {ch}</button>
      {/each}
    </div>
    <TextField label="Text" bind:value={s.text} rows={2} placeholder="Leave empty to show the size" />
    <div class="grid sm:grid-cols-2 gap-3">
      <ColorField label="Background" bind:value={s.bg} />
      <ColorField label="Text colour" bind:value={s.fg} />
    </div>
    <Segmented label="Format" bind:value={s.format} options={[{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }, { value: 'webp', label: 'WebP' }, { value: 'svg', label: 'SVG' }]} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}<div class="card p-5 text-fg-2" role="status">{error}</div>{/if}
    <div class="card p-3 {error ? 'hidden' : ''}">
      <canvas bind:this={canvas} class="block mx-auto max-w-full max-h-[60vh] w-auto h-auto" role="img" aria-label="Placeholder preview"></canvas>
    </div>
    {#if !error}
      <ResultCard tone="primary" label={name} value={out ? fmtBytes(out.size) : outError || 'Rendering…'} sub="{w} × {h} px" copy={null}>
        <button type="button" class="btn btn-primary mt-3" disabled={!out} onclick={() => out && downloadBlob(out, name)}>
          <span class="text-[18px] flex">{@html iDownload}</span>Download
        </button>
      </ResultCard>
    {/if}
  </div>
</div>
