<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes, baseName, loadBitmap, makeCanvas, canvasToBlob, downloadFiles, type OutFile } from '../../lib/files';
  import { blobImage } from '../../lib/media';
  import { parseNum } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import {
    ICO_SIZES, FAVICON_ICO, FAVICON_PNGS, appIconFiles, iosContents, webManifest, linkSnippet, writeIco,
    pickIcoSizes, textScale, fitRect, cornerRadius, type Kind,
  } from './logic';

  // kind: '' favicon package (image or text), 'text' text favicon, 'ico' image to .ico, 'app' iOS/Android app icons.
  let { slug, kind = '' }: { slug: string; kind?: Kind } = $props();

  const s = toolState(slug, {
    source: 'text', text: 'H', weight: '700', fg: '#ffffff', bg: '#1d5cf0', shape: 'rounded',
    pad: kind === 'app' ? '10' : '0', fill: kind === 'app', fillColor: '#ffffff',
    name: 'My site', sizes: ['16', '32', '48', '256'],
  });
  const mode = $derived(kind === 'text' ? 'text' : kind === '' ? s.source : 'image');
  const FONT = 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji"';

  type Src = { name: string; img: CanvasImageSource; w: number; h: number };
  let src = $state.raw<Src | null>(null);
  let loadErr = $state('');

  async function open(files: File[]) {
    const f = files[0];
    loadErr = '';
    try {
      let img: CanvasImageSource, w: number, h: number;
      try {
        const b = await loadBitmap(f);
        [img, w, h] = [b, b.width, b.height];
      } catch {
        const el = await blobImage(f); // SVG and other formats createImageBitmap can't read
        [img, w, h] = [el, el.naturalWidth || 512, el.naturalHeight || 512];
      }
      if (w * h > 50e6) { loadErr = 'That image is over 50 megapixels. Use a smaller one; icons never need more than 1024 px.'; return; }
      src = { name: f.name, img, w, h };
    } catch {
      loadErr = `${f.name} could not be read as an image.`;
    }
  }

  type Opts = typeof s;
  function draw(o: Opts, size: number, img: Src | null): HTMLCanvasElement {
    const { canvas, ctx } = makeCanvas(size, size);
    const shape = () => { ctx.beginPath(); ctx.roundRect(0, 0, size, size, cornerRadius(o.shape, size)); };
    if (mode === 'text') {
      shape(); ctx.fillStyle = o.bg; ctx.fill();
      const t = o.text.trim();
      let px = size * textScale(t);
      ctx.font = `${o.weight} ${px}px ${FONT}`;
      let m = ctx.measureText(t);
      if (m.width > size * 0.84) { px *= (size * 0.84) / m.width; ctx.font = `${o.weight} ${px}px ${FONT}`; m = ctx.measureText(t); }
      ctx.fillStyle = o.fg;
      ctx.textAlign = 'center';
      ctx.fillText(t, size / 2, size / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    } else if (img) {
      if (o.fill) { shape(); ctx.fillStyle = o.fillColor; ctx.fill(); }
      if (o.shape !== 'square') { shape(); ctx.clip(); }
      ctx.imageSmoothingQuality = 'high';
      const f = fitRect(img.w, img.h, size, parseNum(o.pad) || 0);
      ctx.drawImage(img.img, f.x, f.y, f.w, f.h);
    }
    return canvas;
  }

  type Out = { files: OutFile[]; sizes: number[]; previews: Map<number, HTMLCanvasElement>; main: string; error?: string };
  async function build(o: Opts, img: Src | null): Promise<Out | null> {
    if (mode === 'image' && !img) return null;
    const previews = new Map<number, HTMLCanvasElement>();
    const blobs = new Map<number, Promise<Blob>>();
    const png = (size: number) => {
      let b = blobs.get(size);
      if (!b) {
        const c = draw(o, size, img);
        previews.set(size, c);
        b = canvasToBlob(c);
        blobs.set(size, b);
      }
      return b;
    };
    const ico = async (sizes: number[]) => new Blob([writeIco(await Promise.all(sizes.map(async (size) => ({ size, png: new Uint8Array(await (await png(size)).arrayBuffer()) }))))], { type: 'image/x-icon' });

    if (kind === 'ico') {
      const sizes = pickIcoSizes(o.sizes);
      if (!sizes.length) return { files: [], sizes, previews, main: '', error: 'Pick at least one size.' };
      const name = `${baseName(img?.name ?? 'icon')}.ico`;
      return { files: [{ name, data: await ico(sizes) }], sizes, previews, main: name };
    }
    if (kind === 'app') {
      const files: OutFile[] = [];
      for (const f of appIconFiles()) files.push({ name: f.name, data: await png(f.size) });
      const c = iosContents();
      files.push({ name: c.name, data: c.text });
      return { files, sizes: [180, 192], previews, main: 'app-icons.zip' };
    }
    const files: OutFile[] = [{ name: 'favicon.ico', data: await ico(FAVICON_ICO) }];
    for (const f of FAVICON_PNGS) files.push({ name: f.name, data: await png(f.size) });
    const theme = mode === 'text' ? o.bg : o.fill ? o.fillColor : '#ffffff';
    files.push({ name: 'site.webmanifest', data: webManifest(o.name, theme, theme) });
    return { files, sizes: [16, 32, 180], previews, main: 'favicon.zip' };
  }

  let out = $state.raw<Out | null>(null);
  let failed = $state('');
  let gen = 0;
  $effect(() => {
    const o: Opts = { ...s, sizes: [...s.sizes] }; // plain copy; tracks every field
    const img = src;
    void mode;
    const id = ++gen;
    const t = setTimeout(() => {
      build(o, img).then((r) => { if (id === gen) { out = r; failed = ''; } })
        .catch(() => { if (id === gen) { out = null; failed = 'The icons could not be drawn in this browser.'; } });
    }, 80);
    return () => clearTimeout(t);
  });

  // Previews are painted straight onto canvases: no object URLs, so nothing shows up as a request.
  // (bind:this + $effect, not a use: action: actions add runtime to the shared core chunk on every page.)
  let views = $state<Record<number, HTMLCanvasElement | null>>({});
  let tab = $state<HTMLCanvasElement | null>(null);
  const paint = (node: HTMLCanvasElement | null | undefined, from: HTMLCanvasElement | undefined) => {
    if (!node || !from) return;
    node.width = from.width; node.height = from.height; node.getContext('2d')?.drawImage(from, 0, 0);
  };
  $effect(() => {
    if (!out) return;
    for (const z of out.sizes) paint(views[z], out.previews.get(z));
    paint(tab, out.previews.get(16));
  });

  const size = (d: OutFile['data']) => (d instanceof Blob ? d.size : typeof d === 'string' ? new TextEncoder().encode(d).length : d.length);
  const total = $derived(out ? out.files.reduce((t, f) => t + size(f.data), 0) : 0);
  const snippet = $derived(linkSnippet(mode === 'text' ? s.bg : s.fill ? s.fillColor : '#ffffff'));
  const shapes = [{ value: 'square', label: 'Square' }, { value: 'rounded', label: 'Rounded' }, { value: 'circle', label: 'Circle' }];
  const colour = 'h-11 w-full rounded-sm border border-line-strong bg-surface p-1 cursor-pointer';
  const what = $derived(kind === 'ico' ? 'an .ico file' : kind === 'app' ? 'iOS and Android app icons' : 'a favicon package');

  function toggleSize(v: string, on: boolean) {
    s.sizes = on ? [...new Set([...s.sizes, v])] : s.sizes.filter((x) => x !== v);
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    {#if kind === ''}<Tabs id="favsrc" label="Source" bind:value={s.source} options={[{ value: 'text', label: 'Text or emoji' }, { value: 'image', label: 'Image' }]} />{/if}
    <div class="card p-5 grid gap-4" role={kind === '' ? 'tabpanel' : undefined} id={kind === '' ? 'favsrc-panel' : undefined} aria-labelledby={kind === '' ? `favsrc-${s.source}` : undefined}>
      {#if mode === 'text'}
        <TextField label="Text" bind:value={s.text} hint="One to three letters or an emoji read best at 16 px." />
        <div class="grid grid-cols-2 gap-4">
          <label class="block"><span class="label">Text colour</span><input type="color" bind:value={s.fg} class={colour} /></label>
          <label class="block"><span class="label">Background</span><input type="color" bind:value={s.bg} class={colour} /></label>
        </div>
        <Select label="Weight" bind:value={s.weight} options={[{ value: '400', label: 'Regular' }, { value: '600', label: 'Semibold' }, { value: '700', label: 'Bold' }, { value: '800', label: 'Extra bold' }]} />
      {:else}
        <FileDrop label="Image" accept="image/*" onfiles={open} compact={!!src} hint="PNG, JPG, WebP or SVG. Square, 512 px or larger works best." />
        {#if loadErr}<p class="hint-error" role="status">{loadErr}</p>{/if}
        {#if src}
          <p class="text-sm break-all">{src.name} <span class="text-fg-3">· {src.w} × {src.h}</span></p>
        {/if}
        <NumberInput label="Padding" bind:value={s.pad} suffix="%" min={0} max={40} hint="Space around the image on each side." />
        <Toggle label="Fill background" bind:checked={s.fill} hint={kind === 'app' ? 'iOS shows transparent areas as black, so keep this on.' : 'Off keeps transparency.'} />
        {#if s.fill}<label class="block"><span class="label">Background colour</span><input type="color" bind:value={s.fillColor} class={colour} /></label>{/if}
      {/if}
      {#if kind !== 'app'}<Segmented label="Shape" bind:value={s.shape} options={shapes} />{/if}
      {#if kind === 'ico'}
        <fieldset>
          <legend class="label">Sizes in the .ico</legend>
          <div class="flex flex-wrap gap-x-4 gap-y-1">
            {#each ICO_SIZES as z (z)}
              <label class="inline-flex items-center gap-2 min-h-11 text-sm cursor-pointer">
                <input type="checkbox" class="size-4 accent-primary" checked={s.sizes.includes(String(z))} onchange={(e) => toggleSize(String(z), e.currentTarget.checked)} />{z} px
              </label>
            {/each}
          </div>
        </fieldset>
      {/if}
      {#if kind === '' || kind === 'text'}<TextField label="Site name" bind:value={s.name} hint="Used in site.webmanifest." />{/if}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !out}
      <div class="card p-5 text-fg-2" role="status">
        {failed || (mode === 'image' && !src ? `Choose an image to make ${what}. It is drawn in this tab; nothing is uploaded.` : 'Drawing…')}
      </div>
    {:else if out.error}
      <div class="card p-5 text-fg-2" role="status">{out.error}</div>
    {:else}
      <ResultCard tone="primary" label={out.main} value={fmtBytes(total)} copy={null} sub="{out.files.length} {out.files.length === 1 ? 'file' : 'files'}{kind === 'ico' ? ` · ${out.sizes.length} ${out.sizes.length === 1 ? 'size' : 'sizes'}` : ''}">
        <button type="button" class="btn btn-primary mt-3" onclick={() => out && downloadFiles(out.files, out.main)}>
          <span class="text-[18px] flex">{@html iDownload}</span>Download {kind === 'ico' ? '.ico' : 'ZIP'}
        </button>
      </ResultCard>

      <div class="card p-5 grid gap-4">
        <p class="text-sm font-semibold">Preview</p>
        <div class="flex flex-wrap items-end gap-5">
          {#each out.sizes as z (z)}
            {@const b = out.previews.get(z)}
            {#if b}
              <figure class="grid justify-items-center gap-1.5">
                <div class="bg-subtle rounded-md p-2 grid place-items-center">
                  <canvas bind:this={views[z]} aria-hidden="true" class="block max-w-32 h-auto {kind === 'app' ? (z === 180 ? 'rounded-[22%]' : 'rounded-full') : ''}"></canvas>
                </div>
                <figcaption class="text-xs text-fg-3">{kind === 'app' ? (z === 180 ? 'iOS' : 'Android') : z === 180 ? 'Apple touch' : `${z} px`}</figcaption>
              </figure>
            {/if}
          {/each}
          {#if kind !== 'app' && kind !== 'ico' && out.previews.get(16)}
            <figure class="grid gap-1.5">
              <div class="flex items-center gap-2 rounded-t-lg border border-line border-b-0 bg-subtle px-3 h-9 max-w-52">
                <canvas bind:this={tab} aria-hidden="true" class="block size-4"></canvas>
                <span class="text-xs truncate">{s.name.trim() || 'My site'}</span>
              </div>
              <figcaption class="text-xs text-fg-3">In a browser tab</figcaption>
            </figure>
          {/if}
        </div>
      </div>

      <div class="card overflow-hidden">
        <p class="px-4 py-2.5 border-b border-line text-sm font-semibold">Files</p>
        <div class="max-h-72 overflow-auto" tabindex="0" role="region" aria-label="Files in the download">
        <ul class="text-sm">
          {#each out.files as f (f.name)}
            <li class="flex items-center gap-3 px-4 min-h-10 border-t border-line first:border-t-0">
              <span class="flex-1 min-w-0 break-all py-2">{f.name}</span>
              <span class="shrink-0 text-fg-3 text-[13px] tabular">{fmtBytes(size(f.data))}</span>
            </li>
          {/each}
        </ul>
        </div>
      </div>

      {#if kind === '' || kind === 'text'}
        <div class="card p-5 grid gap-3">
          <div class="flex items-center justify-between gap-3">
            <p class="text-sm font-semibold">HTML for the page head</p>
            <CopyButton text={snippet} small label="Copy HTML" />
          </div>
          <pre class="text-[13px] font-mono bg-subtle rounded-md p-3 overflow-x-auto" tabindex="0" role="region" aria-label="HTML snippet">{snippet}</pre>
        </div>
      {/if}
    {/if}
  </div>
</div>
