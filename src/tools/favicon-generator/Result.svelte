<script lang="ts">
  // The result side of the favicon tools: draws every size, writes the .ico/ZIP, previews and the
  // download. Loaded after the page so its first load carries only the form.
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { fmtBytes, baseName, makeCanvas, canvasToBlob, downloadFiles, type OutFile } from '../../lib/files';
  import { parseNum } from '../../lib/num';
  import { iDownload } from '../../lib/icons';
  import {
    FAVICON_ICO, FAVICON_PNGS, appIconFiles, iosContents, webManifest, linkSnippet, writeIco,
    pickIcoSizes, textScale, fitRect, cornerRadius, type Kind, type Src,
  } from './logic';

  type Opts = {
    source: string; text: string; weight: string; fg: string; bg: string; shape: string;
    pad: string; fill: boolean; fillColor: string; name: string; sizes: string[];
  };
  let { s, kind, mode, src, idle }: { s: Opts; kind: Kind; mode: string; src: Src | null; idle: string } = $props();
  const FONT = 'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji"';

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
</script>

  <div class="grid gap-4 min-w-0">
    {#if !out}
      <div class="card p-5 text-fg-2" role="status">
        {failed || idle}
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
