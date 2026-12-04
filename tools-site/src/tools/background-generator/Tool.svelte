<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import ColorField from '../social-image-maker/ColorInput.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { randInt } from '../../lib/random';
  import { fmtBytes, canvasToBlob, makeCanvas } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload, iRefresh } from '../../lib/icons';
  import { gradientLine } from '../social-image-maker/logic';
  import { SIZES, PATTERNS, resolveSize, patternTile, addGrain, fileName } from './logic';

  // `start` picks the first-load design for the preset pages; every page has all three layers.
  let { slug, start = 'gradient' }: { slug: string; start?: 'gradient' | 'pattern' | 'noise' } = $props();
  const base = {
    size: '1920x1080', w: '1600', h: '900', fill: 'linear', c1: '#1d5cf0', c2: '#a855f7', c3: '#f97316', three: false, angle: '135',
    pattern: 'none', pfg: '#ffffff', palpha: '25', cell: '48', weight: '20',
    grain: '0', mono: true, grainSize: '1', seed: '1', format: 'png',
  };
  const s = toolState(slug, start === 'pattern'
    ? { ...base, fill: 'solid', c1: '#f5f6f8', pattern: 'dots', pfg: '#1d5cf0', palpha: '40', cell: '32', weight: '25' }
    : start === 'noise' ? { ...base, size: '512x512', fill: 'solid', c1: '#c9c1b4', grain: '35' } : base);
  const prefix = start === 'gradient' ? 'background' : start;

  const dims = $derived(resolveSize(s.size, parseNum(s.w), parseNum(s.h)));
  const error = $derived('error' in dims ? dims.error : '');
  const ext = $derived(s.format === 'jpeg' ? 'jpg' : s.format);
  const name = $derived('w' in dims ? fileName(prefix, dims.w, dims.h, ext) : '');
  const clamp = (v: string, lo: number, hi: number, d: number) => { const n = parseNum(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

  let canvas = $state<HTMLCanvasElement>();
  let out = $state<Blob | null>(null);
  let outError = $state('');

  $effect(() => {
    if (!canvas || error || !('w' in dims)) { out = null; return; }
    const { w, h } = dims, c = canvas;
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const stops = s.three ? [s.c1, s.c2, s.c3] : [s.c1, s.c2];
    if (s.fill === 'solid') ctx.fillStyle = s.c1;
    else {
      const angle = clamp(s.angle, -3600, 3600, 135);
      const g = s.fill === 'radial' ? ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2)
        : s.fill === 'conic' ? ctx.createConicGradient(((angle - 90) * Math.PI) / 180, w / 2, h / 2)
        : (({ x0, y0, x1, y1 }) => ctx.createLinearGradient(x0, y0, x1, y1))(gradientLine(w, h, angle));
      // A conic gradient wraps around, so repeat the first colour at the end to avoid a seam.
      const list = s.fill === 'conic' ? [...stops, stops[0]] : stops;
      list.forEach((col, i) => g.addColorStop(i / (list.length - 1), col));
      ctx.fillStyle = g;
    }
    ctx.fillRect(0, 0, w, h);

    if (s.pattern !== 'none') {
      const tile = patternTile(s.pattern, clamp(s.cell, 4, 1000, 48), clamp(s.weight, 2, 95, 20) / 100);
      const { canvas: tc, ctx: tx } = makeCanvas(tile.size, tile.size);
      tx.fillStyle = tx.strokeStyle = s.pfg;
      for (const sh of tile.shapes) {
        tx.beginPath();
        if (sh.type === 'rect') tx.rect(sh.x, sh.y, sh.w, sh.h);
        else if (sh.type === 'circle') tx.arc(sh.cx, sh.cy, sh.r, 0, Math.PI * 2);
        else { tx.moveTo(sh.points[0], sh.points[1]); for (let i = 2; i < sh.points.length; i += 2) tx.lineTo(sh.points[i], sh.points[i + 1]); }
        if (sh.type === 'line') { tx.lineWidth = sh.width; tx.lineJoin = 'round'; tx.stroke(); } else tx.fill();
      }
      ctx.globalAlpha = clamp(s.palpha, 0, 100, 25) / 100;
      ctx.fillStyle = ctx.createPattern(tc, 'repeat')!;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    const strength = clamp(s.grain, 0, 100, 0);
    if (strength > 0) {
      // ponytail: grain runs on the main thread (~50 ms at 4K); move to a worker if bigger sizes are allowed.
      const img = ctx.getImageData(0, 0, w, h);
      addGrain(img.data, w, h, { strength, mono: s.mono, grain: clamp(s.grainSize, 1, 8, 1), seed: Math.trunc(clamp(s.seed, 0, 2 ** 31, 1)) });
      ctx.putImageData(img, 0, 0);
    }

    out = null; outError = '';
    const type = `image/${s.format}`;
    const t = setTimeout(() => canvasToBlob(c, type, 0.92).then((b) => (out = b)).catch((e: Error) => (outError = e.message)), 300);
    return () => clearTimeout(t);
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <Select label="Size" bind:value={s.size} options={SIZES.map((o) => ({ value: o.id, label: o.label }))} />
      {#if s.size === 'custom'}
        <div class="grid grid-cols-2 gap-3">
          <NumberInput label="Width" bind:value={s.w} suffix="px" integer min={1} max={8192} />
          <NumberInput label="Height" bind:value={s.h} suffix="px" integer min={1} max={8192} />
        </div>
      {/if}
    </div>

    <details class="card" open={start === 'gradient' || start === 'pattern'}>
      <summary class="flex items-center px-5 min-h-12 font-semibold text-sm cursor-pointer">Fill</summary>
      <div class="px-5 pb-5 grid gap-4">
        <Segmented label="Fill type" bind:value={s.fill} options={[{ value: 'solid', label: 'Solid' }, { value: 'linear', label: 'Linear' }, { value: 'radial', label: 'Radial' }, { value: 'conic', label: 'Conic' }]} />
        <div class="grid sm:grid-cols-2 gap-3">
          <ColorField label={s.fill === 'solid' ? 'Colour' : 'Colour 1'} bind:value={s.c1} />
          {#if s.fill !== 'solid'}
            <ColorField label="Colour 2" bind:value={s.c2} />
            {#if s.three}<ColorField label="Colour 3" bind:value={s.c3} />{/if}
          {/if}
        </div>
        {#if s.fill !== 'solid'}
          <Toggle label="Third colour" bind:checked={s.three} />
          {#if s.fill !== 'radial'}<NumberInput label="Angle" bind:value={s.angle} suffix="°" hint="0° points up, 90° to the right, as in CSS." />{/if}
        {/if}
      </div>
    </details>

    <details class="card" open={start === 'pattern'}>
      <summary class="flex items-center px-5 min-h-12 font-semibold text-sm cursor-pointer">Pattern</summary>
      <div class="px-5 pb-5 grid gap-4">
        <Select label="Pattern" bind:value={s.pattern} options={PATTERNS} />
        {#if s.pattern !== 'none'}
          <ColorField label="Pattern colour" bind:value={s.pfg} />
          <div class="grid grid-cols-3 gap-3">
            <NumberInput label="Cell size" bind:value={s.cell} suffix="px" min={4} max={1000} />
            <NumberInput label="Weight" bind:value={s.weight} suffix="%" min={2} max={95} />
            <NumberInput label="Opacity" bind:value={s.palpha} suffix="%" min={0} max={100} />
          </div>
        {/if}
      </div>
    </details>

    <details class="card" open={start === 'noise'}>
      <summary class="flex items-center px-5 min-h-12 font-semibold text-sm cursor-pointer">Grain</summary>
      <div class="px-5 pb-5 grid gap-4">
        <div class="grid grid-cols-2 gap-3">
          <NumberInput label="Grain amount" bind:value={s.grain} suffix="%" min={0} max={100} hint="0 turns grain off. The seed makes it repeatable." />
          <NumberInput label="Grain size" bind:value={s.grainSize} suffix="px" integer min={1} max={8} />
        </div>
        <Toggle label="Greyscale grain" bind:checked={s.mono} />
        <div class="flex items-end gap-3">
          <NumberInput label="Seed" bind:value={s.seed} integer min={0} class="flex-1" />
          <button type="button" class="btn btn-secondary" onclick={() => (s.seed = String(randInt(1, 999999)))}>
            <span class="text-[16px] flex">{@html iRefresh}</span>New grain
          </button>
        </div>
      </div>
    </details>
  </div>

  <div class="grid gap-4 min-w-0 lg:sticky lg:top-20">
    {#if error}<div class="card p-5 text-fg-2" role="status">{error}</div>{/if}
    <div class="card p-3 {error ? 'hidden' : ''}">
      <canvas bind:this={canvas} class="block mx-auto max-w-full max-h-[70vh] w-auto h-auto rounded-md" role="img" aria-label="Preview of the background"></canvas>
    </div>
    {#if !error && 'w' in dims}
      <ResultCard tone="primary" label={name} value={out ? fmtBytes(out.size) : outError || 'Rendering…'} sub="{dims.w} × {dims.h} px" copy={null}>
        <div class="flex flex-wrap items-center gap-3 mt-3">
          <button type="button" class="btn btn-primary" disabled={!out} onclick={() => out && downloadBlob(out, name)}>
            <span class="text-[18px] flex">{@html iDownload}</span>Download
          </button>
          <Segmented label="Format" hideLabel bind:value={s.format} options={[{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }, { value: 'webp', label: 'WebP' }]} />
        </div>
      </ResultCard>
    {/if}
  </div>
</div>
