<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import { downloadFiles, baseName } from '../../lib/files';
  import { parseNum } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import Preview from '../image-convert/Preview.svelte';
  import { ACCEPT, EXT, type OutFormat } from '../image-convert/formats';
  import { openImage, render, encode, resolveOutput, type Source } from '../image-convert/image';
  import { describeTiles, splitGrid, tileName, validateSplit } from './logic';

  let { s, initial = [] }: { s: { rows: string; cols: string }; initial?: File[] } = $props();

  let file = $state<File | null>(null);
  let src = $state.raw<Source | null>(null);
  let out = $state.raw<{ fmt: OutFormat; background: string | null } | null>(null);
  let openError = $state('');
  let progress = $state('');

  async function open(files: File[]) {
    const f = files[0];
    src = null; out = null; openError = ''; file = f;
    try {
      const next = await openImage(f);
      if (file !== f) { next.close(); return; }
      out = await resolveOutput(next, { format: 'same', quality: 0.92 });
      src = next;
    } catch (e) { openError = e instanceof Error ? e.message : 'This image could not be opened.'; }
  }
  $effect(() => { const cur = src; return () => cur?.close(); });
  if (initial.length) open(initial);

  const W = $derived(src?.width ?? 1), H = $derived(src?.height ?? 1);
  const rows = $derived(parseNum(s.rows)), cols = $derived(parseNum(s.cols));
  const error = $derived(src ? validateSplit(W, H, rows, cols) : null);
  const tiles = $derived(src && !error ? splitGrid(W, H, rows, cols) : []);
  const base = $derived(file ? baseName(file.name) : 'image');
  const ext = $derived(out ? EXT[out.fmt] : 'png');
  // Inner cut lines as percentages of the image.
  const xs = $derived(tiles.filter((t) => t.row === 1 && t.col > 1).map((t) => (t.x / W) * 100));
  const ys = $derived(tiles.filter((t) => t.col === 1 && t.row > 1).map((t) => (t.y / H) * 100));

  async function downloadAll() {
    if (!src || !out || !tiles.length) return;
    const list = tiles, sr = src, o = out, b = base, e = ext;
    const files: { name: string; data: Blob }[] = [];
    try {
      for (const [i, t] of list.entries()) {
        progress = `Preparing tile ${i + 1} of ${list.length}…`;
        const blob = await encode(render(sr, { crop: t, width: t.w, height: t.h, background: o.background }), o.fmt, 0.92);
        files.push({ name: tileName(b, t, e), data: blob });
      }
      await downloadFiles(files, `${b}-tiles.zip`);
      progress = '';
    } catch (err) { progress = err instanceof Error ? err.message : 'The tiles could not be saved.'; }
  }
  const presets = [[1, 2], [1, 3], [2, 2], [3, 3]] as const;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Image" accept={ACCEPT} onfiles={open} compact={!!file} hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG." />
    {#if openError}
      <div class="card p-5 text-fg-2" role="status">{openError}</div>
    {:else if src && file}
      <div class="card p-4 grid place-items-center bg-subtle min-w-0">
        <div class="relative" style="width:min(100%, calc(65vh * {W / H}))">
          <Preview blob={file} label="Image to split: {file.name}" class="block w-full h-auto" />
          {#each xs as x (x)}<span aria-hidden="true" class="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.4)]" style="left:{x}%"></span>{/each}
          {#each ys as y (y)}<span aria-hidden="true" class="absolute inset-x-0 h-0.5 -translate-y-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.4)]" style="top:{y}%"></span>{/each}
        </div>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Opening…</div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <div class="flex flex-wrap gap-2" role="group" aria-label="Common grids">
        {#each presets as [r, c] (`${r}x${c}`)}
          <button type="button" class="btn btn-secondary btn-sm" aria-pressed={rows === r && cols === c} onclick={() => { s.rows = String(r); s.cols = String(c); }}>{r} × {c}</button>
        {/each}
      </div>
      <div class="grid grid-cols-2 gap-3">
        <NumberInput label="Rows" bind:value={s.rows} integer min={1} max={20} />
        <NumberInput label="Columns" bind:value={s.cols} integer min={1} max={20} />
      </div>
      {#if error}<p class="hint-error" role="status">{error}</p>{/if}
    </div>
    {#if tiles.length && file}
      <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
        <p class="text-2xl font-bold text-primary tabular">{describeTiles(tiles)}</p>
        <p class="text-[13px] text-fg-2 break-all">{tileName(base, tiles[0], ext)}{tiles.length > 1 ? ` … ${tileName(base, tiles[tiles.length - 1], ext)}` : ''}</p>
        <p class="text-[13px] text-fg-2">From {W} × {H}. Numbered by row, then column.</p>
        <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" onclick={downloadAll}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>{tiles.length > 1 ? 'Download all tiles (ZIP)' : 'Download tile'}</button></div>
        {#if progress}<p class="text-[13px] text-fg-2" role="status">{progress}</p>{/if}
      </div>
    {/if}
  </div>
</div>
