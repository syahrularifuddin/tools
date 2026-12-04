<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { onDestroy } from 'svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iDownload, iTrash, iX } from '../../lib/icons';
  import { pack, validate, cssName, uniqueNames, toCss, toJson, type Layout } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { layout: 'row', columns: '4', padding: '0', uniform: false, name: 'sprites' });

  type Item = { id: number; file: string; img: CanvasImageSource; w: number; h: number };
  let items = $state.raw<Item[]>([]);
  let loadErr = $state('');
  let nextId = 0;
  let io = $state.raw<typeof import('./io') | null>(null);

  async function add(files: File[]) {
    loadErr = '';
    try { io ??= await import('./io'); } catch { loadErr = 'Part of this tool failed to load. Reload the page and try again.'; return; }
    const { loadBitmap, blobImage } = io;
    const bad: string[] = [];
    const added: Item[] = [];
    for (const f of files) {
      try {
        let img: CanvasImageSource, w: number, h: number;
        try { const b = await loadBitmap(f); [img, w, h] = [b, b.width, b.height]; }
        catch { const el = await blobImage(f); [img, w, h] = [el, el.naturalWidth, el.naturalHeight]; }
        if (!w || !h || w * h > 50e6) { free(img); throw new Error('size'); }
        added.push({ id: nextId++, file: f.name, img, w, h });
      } catch { bad.push(f.name); }
    }
    items = [...items, ...added];
    if (bad.length) loadErr = `Skipped (not a readable image, or over 50 megapixels): ${bad.join(', ')}`;
  }

  const free = (img: CanvasImageSource) => { if (img instanceof ImageBitmap) img.close(); };
  function drop(keep: (it: Item) => boolean) {
    for (const it of items) if (!keep(it)) free(it.img);
    items = items.filter(keep);
  }
  onDestroy(() => items.forEach((it) => free(it.img)));

  const names = $derived(uniqueNames(items.map((i) => cssName(i.file))));
  const sheet = $derived(pack(items.map((it, k) => ({ name: names[k], w: it.w, h: it.h })), {
    layout: s.layout as Layout, columns: parseNum(s.columns), padding: parseNum(s.padding), uniform: s.uniform,
  }));
  const error = $derived(items.length ? validate(sheet) : null);
  const base = $derived(cssName(s.name.trim() || 'sprites'));
  const image = $derived(`${base}.png`);
  const css = $derived(toCss(sheet, image));
  const json = $derived(toJson(sheet, image));

  let png = $state.raw<Blob | null>(null);
  let drawn = $state.raw<HTMLCanvasElement | null>(null);
  let failed = $state('');
  let gen = 0;
  $effect(() => {
    const sh = sheet, list = items, x = io, id = ++gen;
    png = null; drawn = null; failed = '';
    if (!list.length || error || !x) return;
    const t = setTimeout(() => {
      const { canvas, ctx } = x.makeCanvas(sh.width, sh.height);
      sh.frames.forEach((f, k) => ctx.drawImage(list[k].img, f.x, f.y, f.w, f.h));
      x.canvasToBlob(canvas).then((b) => { if (id === gen) { png = b; drawn = canvas; } })
        .catch(() => { if (id === gen) failed = 'The sheet could not be drawn in this browser.'; });
    }, 60);
    return () => clearTimeout(t);
  });

  // The preview is painted onto a canvas (no object URL, so nothing shows up as a request).
  // (bind:this + $effect, not a use: action: actions add runtime to the shared core chunk on every page.)
  let view = $state<HTMLCanvasElement | null>(null);
  $effect(() => {
    if (!view || !drawn) return;
    view.width = drawn.width; view.height = drawn.height; view.getContext('2d')?.drawImage(drawn, 0, 0);
  });

  const layouts = [{ value: 'row', label: 'Row' }, { value: 'column', label: 'Column' }, { value: 'grid', label: 'Grid' }];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <FileDrop label="Images" multiple accept="image/*" onfiles={add} compact={items.length > 0} hint="Each pick adds to the sheet, in order." />
    {#if loadErr}<p class="hint-error" role="status">{loadErr}</p>{/if}
    <Segmented label="Layout" bind:value={s.layout} options={layouts} />
    <div class="grid grid-cols-2 gap-4">
      {#if s.layout === 'grid'}<NumberInput label="Columns" bind:value={s.columns} min={1} max={256} integer />{/if}
      <NumberInput label="Padding" bind:value={s.padding} suffix="px" min={0} max={512} integer />
    </div>
    {#if s.layout !== 'grid'}<Toggle label="Equal cells" bind:checked={s.uniform} hint="Every cell as big as the largest image." />{/if}
    <TextField label="Sheet name" bind:value={s.name} hint="File name and the image in the CSS." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !items.length}
      <div class="card p-5 text-fg-2">Add two or more images (icons, animation frames, game tiles) to pack them into one PNG with matching CSS classes and a JSON frame map. Nothing is uploaded.</div>
    {:else}
      {#if error || failed}
        <div class="card p-5 text-fg-2" role="status">{error || failed}</div>
      {:else}
        <ResultCard tone="primary" label="Sprite sheet" value="{sheet.width} × {sheet.height} px" copy={null}
          sub="{items.length} {items.length === 1 ? 'sprite' : 'sprites'} · {png && io ? `${image} ${io.fmtBytes(png.size)}` : 'Drawing…'}">
          <div class="flex flex-wrap gap-2 mt-3">
            <button type="button" class="btn btn-primary" disabled={!png} onclick={() => png && io?.downloadFiles([{ name: image, data: png }, { name: `${base}.css`, data: css }, { name: `${base}.json`, data: json }], `${base}.zip`)}>
              <span class="text-[18px] flex">{@html iDownload}</span>ZIP
            </button>
            <button type="button" class="btn btn-secondary" disabled={!png} onclick={() => png && io?.downloadBlob(png, image)}>PNG</button>
            <button type="button" class="btn btn-ghost" onclick={() => io?.downloadText(css, `${base}.css`, 'text/css')}>CSS</button>
            <button type="button" class="btn btn-ghost" onclick={() => io?.downloadText(json, `${base}.json`, 'application/json')}>JSON</button>
          </div>
        </ResultCard>
        {#if drawn}
          <div class="card p-3 overflow-auto max-h-[28rem] bg-subtle" tabindex="0" role="region" aria-label="Sprite sheet preview">
            <canvas bind:this={view} aria-hidden="true" class="block max-w-none"></canvas>
          </div>
        {/if}
        <div class="card p-5 grid gap-3">
          <div class="flex items-center justify-between gap-3">
            <p class="text-sm font-semibold">CSS</p>
            <CopyButton text={css} small label="Copy CSS" />
          </div>
          <pre class="text-[13px] font-mono bg-subtle rounded-md p-3 overflow-auto max-h-72" tabindex="0" role="region" aria-label="CSS code">{css}</pre>
          <p class="hint">Use as <code>&lt;span class="sprite sprite-{names[0]}"&gt;&lt;/span&gt;</code>.</p>
        </div>
      {/if}
      <div class="card overflow-hidden">
        <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
          <p class="text-sm font-semibold">Sprites</p>
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => drop(() => false)}><span class="text-[15px] flex">{@html iTrash}</span>Clear</button>
        </div>
        <div class="max-h-72 overflow-auto" tabindex="0" role="region" aria-label="Sprites in the sheet">
        <ul class="text-sm">
          {#each items as it, k (it.id)}
            <li class="flex items-center gap-3 px-4 min-h-10 border-t border-line first:border-t-0">
              <span class="flex-1 min-w-0 break-all py-2"><code>.sprite-{names[k]}</code> <span class="text-fg-3">{it.file}</span></span>
              <span class="shrink-0 text-fg-3 text-[13px] tabular">{it.w} × {it.h}</span>
              <button type="button" class="btn btn-ghost btn-sm !px-2 shrink-0" aria-label="Remove {it.file}" onclick={() => drop((x) => x.id !== it.id)}>
                <span class="text-[15px] flex">{@html iX}</span>
              </button>
            </li>
          {/each}
        </ul>
        </div>
      </div>
    {/if}
  </div>
</div>
