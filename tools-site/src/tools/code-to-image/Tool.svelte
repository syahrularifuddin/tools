<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import { LOOKS } from '../social-image-maker/looks';
  import { LANG_OPTIONS, THEME_OPTIONS, prepare, validate } from './options';

  let { slug }: { slug: string } = $props();
  const SAMPLE = `// Sum the prices in a cart
interface Item { name: string; price: number; qty: number }

export function total(items: Item[]): number {
  return items.reduce((sum, i) => sum + i.price * i.qty, 0);
}

console.log(total([{ name: "Tea", price: 4.5, qty: 2 }])); // 9`;
  const s = toolState(slug, {
    code: SAMPLE, lang: 'typescript', theme: 'night', backdrop: 'ocean', title: 'cart.ts',
    fontSize: '18', padding: '48', tab: '2', lineNumbers: true, chrome: true, scale: '2',
  });

  const tab = $derived(Number(s.tab) || 2);
  const code = $derived(prepare(s.code, tab));
  const error = $derived(validate(code));
  const nLines = $derived(error ? 0 : code.split('\n').length);
  const fs = $derived(Math.min(40, Math.max(10, Math.round(parseNum(s.fontSize)) || 18)));
  const pad = $derived(Math.min(160, Math.max(0, Math.round(parseNum(s.padding)) || 0)));

  let canvas = $state<HTMLCanvasElement>();
  let out = $state<Blob | null>(null);
  let px = $state({ w: 0, h: 0 });

  // The highlighter, drawing and PNG helpers load after the page (the canvas is blank until then anyway).
  let draw = $state.raw<typeof import('./draw') | null>(null);
  let loadErr = $state('');
  onMount(() => { import('./draw').then((m) => (draw = m)).catch(() => (loadErr = 'Part of this tool failed to load. Reload the page and try again.')); });

  $effect(() => {
    const d = draw;
    if (!canvas || error || !d) { out = null; return; }
    const c = canvas;
    px = d.drawCode(c, { code, lang: s.lang, theme: s.theme, backdrop: s.backdrop, title: s.title, fs, pad, lineNumbers: s.lineNumbers, chrome: s.chrome, scale: Number(s.scale) || 1 });
    out = null;
    const timer = setTimeout(() => d.canvasToBlob(c).then((b) => (out = b)), 250);
    return () => clearTimeout(timer);
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <TextField label="Code" bind:value={s.code} rows={12} mono error={error && s.code.trim() ? error : ''} />
      <div class="grid grid-cols-2 gap-3">
        <Select label="Language" bind:value={s.lang} options={LANG_OPTIONS} />
        <Select label="Theme" bind:value={s.theme} options={THEME_OPTIONS} />
      </div>
    </div>
    <details class="card" open>
      <summary class="flex items-center px-5 min-h-12 font-semibold text-sm cursor-pointer">Frame</summary>
      <div class="px-5 pb-5 grid gap-4">
        <Select label="Backdrop" bind:value={s.backdrop} options={[...LOOKS.map((l) => ({ value: l.id, label: `${l.label} gradient` })), { value: 'none', label: 'None (transparent)' }]} />
        <div class="grid grid-cols-2 gap-3">
          <NumberInput label="Font size" bind:value={s.fontSize} suffix="px" integer min={10} max={40} />
          <NumberInput label="Padding" bind:value={s.padding} suffix="px" integer min={0} max={160} />
        </div>
        <Toggle label="Window bar" bind:checked={s.chrome} />
        {#if s.chrome}<TextField label="Window title" bind:value={s.title} placeholder="file name" />{/if}
        <Toggle label="Line numbers" bind:checked={s.lineNumbers} />
        <div class="flex flex-wrap gap-x-6 gap-y-4">
          <Segmented label="Tab width" bind:value={s.tab} options={['2', '4', '8']} />
          <Segmented label="Export scale" bind:value={s.scale} options={[{ value: '1', label: '1×' }, { value: '2', label: '2×' }, { value: '3', label: '3×' }]} />
        </div>
      </div>
    </details>
  </div>

  <div class="grid gap-4 min-w-0 lg:sticky lg:top-20">
    {#if error || loadErr}<div class="card p-5 text-fg-2" role="status">{error || loadErr}</div>{/if}
    <div class="card p-3 overflow-auto {error ? 'hidden' : ''}">
      <canvas bind:this={canvas} class="block mx-auto max-w-full h-auto" role="img" aria-label="Image of the code, {LANG_OPTIONS.find((l) => l.value === s.lang)?.label ?? 'plain text'}"></canvas>
    </div>
    {#if !error}
      <ResultCard tone="primary" label="code.png" value={out && draw ? draw.fmtBytes(out.size) : 'Rendering…'} copy={null}
        sub="{fmtInt(nLines)} {nLines === 1 ? 'line' : 'lines'} · {px.w} × {px.h} px">
        <button type="button" class="btn btn-primary mt-3" disabled={!out} onclick={() => out && draw?.downloadFiles([{ name: 'code.png', data: out }])}>
          <span class="text-[18px] flex">{@html iDownload}</span>Download PNG
        </button>
      </ResultCard>
    {/if}
  </div>
</div>
