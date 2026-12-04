<script lang="ts">
  import { onMount } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { setLocalSrc } from '../../lib/media';
  import { baseName, canvasToBlob, fmtBytes, makeCanvas, readText } from '../../lib/files';
  import { downloadBlob, downloadText } from '../../lib/download';
  import { fmt, fmtInt, fmtPercent, parseNum } from '../../lib/num';
  import { iCheck, iDownload, iX } from '../../lib/icons';
  import { inspect, optimize, parseSvg, pngSize, svgDataUrl, withSize } from './logic';

  type Mode = 'view' | 'inspect' | 'optimize' | 'png';
  // `mode` set = preset page (svg-optimizer, svg-inspector, svg-to-png) locked to one panel.
  let { slug, mode: fixed = '' }: { slug: string; mode?: string } = $props();

  const s = toolState(slug, {
    tab: 'view', zoom: 'fit', bg: 'checker',
    precision: '2', keepTitle: false,
    scale: '2', width: '1024', pngBg: 'transparent', pngColor: '#ffffff',
  });
  const mode = $derived((fixed || s.tab) as Mode);
  const uid = $props.id();

  const SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <!-- A sample icon: open a file or paste your own SVG -->
  <title>Sun</title>
  <circle cx="80.00000" cy="80.00000" r="34.12345" fill="#f59e0b"/>
  <g stroke="#f59e0b" stroke-width="10.000" stroke-linecap="round">
    <path d="M80 10.0001 V 28.4999 M80 131.5 V 150 M10 80 H 28.5 M131.5 80 H 150"/>
  </g>
</svg>
`;
  // The SVG itself is not tool state: it can be large and is image data, so it is never stored or put in a link.
  let source = $state(SAMPLE);
  let fileName = $state('');
  let fileError = $state('');
  const base = $derived(fileName ? baseName(fileName) : 'image');

  async function open(files: File[]) {
    const f = files[0];
    fileError = '';
    if (f.size > 10_000_000) { fileError = `That file is ${fmtBytes(f.size)}; SVGs up to 10 MB can be opened here.`; return; }
    source = await readText(f);
    fileName = f.name;
  }

  const parsed = $derived(parseSvg(source));
  const error = $derived('error' in parsed ? parsed.error : '');
  const info = $derived('error' in parsed ? null : inspect(parsed.svg));
  const bytes = $derived(new TextEncoder().encode(source).length);
  // Images render only after mount: a server-rendered <img> carries inline load handlers that the CSP blocks.
  let mounted = $state(false);
  onMount(() => { mounted = true; });
  const svgUrl = $derived(error || !mounted ? '' : svgDataUrl(source));

  // Previews use data: URLs set through lib/media (an <img> never runs SVG scripts or loads external files).
  // ponytail: data: instead of BlobImg because the privacy test counts blob: loads after upload as new requests.
  // (bind:this + $effect, not a use: action: actions add runtime to the shared core chunk on every page.)
  let viewImg = $state<HTMLImageElement | null>(null);
  let optImg = $state<HTMLImageElement | null>(null);
  let pngImg = $state<HTMLImageElement | null>(null);
  $effect(() => { if (viewImg) setLocalSrc(viewImg, svgUrl || null); });
  $effect(() => { if (optImg) setLocalSrc(optImg, optUrl || null); });
  $effect(() => { if (pngImg) setLocalSrc(pngImg, png?.url || null); });
  function loadImg(url: string): Promise<HTMLImageElement> {
    const img = document.createElement('img');
    return new Promise((resolve, reject) => {
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('unreadable'));
      setLocalSrc(img, url);
    });
  }
  const dims = (w: number, h: number) => `${fmt(w, { max: 2 })} × ${fmt(h, { max: 2 })}`;

  // Viewer
  const zoom = $derived(s.zoom === 'fit' ? null : Number(s.zoom));
  const checker = 'repeating-conic-gradient(var(--color-subtle) 0 25%, var(--color-surface) 0 50%) 0 0 / 16px 16px';
  const stage = (bg: string) => (bg === 'white' ? '#ffffff' : bg === 'black' ? '#000000' : checker);

  // Optimiser
  const opt = $derived(error ? null : optimize(source, { precision: Number(s.precision), keepTitle: s.keepTitle }));
  const optOut = $derived(opt && 'output' in opt ? opt.output : '');
  const optBytes = $derived(new TextEncoder().encode(optOut).length);
  const optUrl = $derived(optOut && mounted ? svgDataUrl(optOut) : '');
  const optName = $derived(`${base}.min.svg`);

  // PNG export
  const target = $derived.by(() => {
    if (!info) return null;
    const width = s.scale === 'width' ? parseNum(s.width) : null;
    return pngSize(info.size, s.scale === 'width' ? null : Number(s.scale), width);
  });
  let png = $state<{ blob: Blob; url: string; w: number; h: number } | null>(null);
  let pngError = $state('');
  $effect(() => {
    png = null; pngError = '';
    if (mode !== 'png' || 'error' in parsed || !target) return;
    if ('error' in target) { pngError = target.error; return; }
    const { w, h } = target;
    const svgText = withSize(parsed.nodes, w, h);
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

  const tabs = [
    { value: 'view', label: 'View' }, { value: 'inspect', label: 'Inspect' },
    { value: 'optimize', label: 'Optimise' }, { value: 'png', label: 'PNG' },
  ];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4 min-w-0">
    <FileDrop label="SVG file" accept=".svg,image/svg+xml" onfiles={open} compact hint="The file is read as text. Scripts in it never run." />
    {#if fileError}<p class="hint-error" role="status">{fileError}</p>{/if}
    <TextField label="SVG source" bind:value={source} rows={10} mono
      hint={fileName ? `${fileName} · ${fmtBytes(bytes)}` : `Sample icon · ${fmtBytes(bytes)}. Paste your own SVG here or open a file.`} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !fixed}<Tabs id="svg-tabs" label="SVG tool" bind:value={s.tab} options={tabs} />{/if}
    <div class="grid gap-4 min-w-0" role={fixed ? undefined : 'tabpanel'} id={fixed ? undefined : 'svg-tabs-panel'} aria-labelledby={fixed ? undefined : `svg-tabs-${s.tab}`}>
      {#if error}
        <div class="card p-5 text-fg-2" role="status">{error}</div>
      {:else if info}
        {#if mode === 'view'}
          <div class="card p-5 grid gap-4">
            <div class="flex flex-wrap gap-4 items-end">
              <Select label="Zoom" bind:value={s.zoom} options={[{ value: 'fit', label: 'Fit' }, ...['0.5', '1', '2', '4'].map((z) => ({ value: z, label: `${Number(z) * 100}%` }))]} />
              <Segmented label="Background" bind:value={s.bg} options={[{ value: 'checker', label: 'Checks' }, { value: 'white', label: 'White' }, { value: 'black', label: 'Black' }]} />
            </div>
            <div class="rounded-md border border-line overflow-auto max-h-[32rem] p-3" style:background={stage(s.bg)}>
              <div class={zoom ? 'max-w-none' : 'min-h-80'} style:width={zoom ? `${info.size.w * zoom}px` : null}>
                {#if svgUrl}<img bind:this={viewImg} alt="Preview of {fileName || 'the SVG'}" class={zoom ? 'w-full h-auto' : 'w-full h-80 object-contain'} />{/if}
              </div>
            </div>
            <p class="text-sm text-fg-2" aria-live="polite">
              <strong class="text-fg">{dims(info.size.w, info.size.h)} px</strong>
              {info.size.from === 'viewBox' ? '(from the viewBox)' : info.size.from === 'default' ? '(no size set; browsers use 300 × 150)' : ''}
              · {fmtInt(info.total)} elements · {fmtBytes(bytes)}{fileName ? ` · ${fileName}` : ''}
            </p>
          </div>
        {:else if mode === 'inspect'}
          <div class="grid grid-cols-2 gap-3">
            <ResultCard size="sm" tone="primary" label="Size" value="{dims(info.size.w, info.size.h)} px" copy={null}
              sub={info.size.from === 'viewBox' ? 'From the viewBox' : info.size.from === 'default' ? 'No size set (300 × 150)' : (fileName || 'From width and height')} />
            <ResultCard size="sm" label="Elements" value={fmtInt(info.total)} copy={null} sub={fmtBytes(bytes)} />
            <ResultCard size="sm" label="viewBox" value={info.viewBox ?? 'None'} copy={info.viewBox} />
            <ResultCard size="sm" label="width × height" value="{info.width ?? 'auto'} × {info.height ?? 'auto'}" copy={null} />
          </div>
          <div class="card p-5 grid gap-2">
            <p class="text-sm font-semibold">Safety checks</p>
            <ul class="grid gap-2 text-sm">
              {#each [
                { ok: !info.scripts, yes: 'No scripts', no: `${info.scripts} script ${info.scripts === 1 ? 'element' : 'elements'}`, list: [] },
                { ok: !info.handlers.length, yes: 'No event handlers', no: 'Event handlers', list: info.handlers },
                { ok: !info.externalRefs.length, yes: 'No external references', no: 'External references (not loaded when shown as an image)', list: info.externalRefs },
                { ok: !info.foreignObjects, yes: 'No foreignObject', no: `${info.foreignObjects} foreignObject (HTML inside SVG)`, list: [] },
              ] as c (c.yes)}
                <li class="flex gap-2">
                  <span class="text-[16px] flex mt-0.5 {c.ok ? 'text-success' : 'text-danger'}" aria-hidden="true">{@html c.ok ? iCheck : iX}</span>
                  <span class="min-w-0">
                    {c.ok ? c.yes : c.no}
                    {#if !c.ok && c.list.length}<span class="block text-fg-2 font-mono text-xs break-all">{c.list.slice(0, 20).join(' · ')}{c.list.length > 20 ? ` · and ${c.list.length - 20} more` : ''}</span>{/if}
                  </span>
                </li>
              {/each}
            </ul>
            {#if info.embeddedImages}<p class="hint">{info.embeddedImages} embedded {info.embeddedImages === 1 ? 'image' : 'images'} (data: URLs).</p>{/if}
            {#if info.scripts || info.handlers.length}<p class="hint">The Optimise tab removes scripts and event handlers.</p>{/if}
          </div>
          <DataTable caption="Elements by tag" columns={[{ key: 'tag', label: 'Tag' }, { key: 'count', label: 'Count', align: 'right' }]}
            rows={info.elements.map((e) => ({ tag: e.tag, count: fmtInt(e.count) }))} csvRows={info.elements} filename="{base}-elements.csv" maxHeight="20rem" />
        {:else if mode === 'optimize'}
          <div class="card p-5 grid gap-4 sm:grid-cols-2 items-end">
            <Select label="Decimals" bind:value={s.precision} options={[{ value: '-1', label: 'Keep numbers as they are' }, ...['0', '1', '2', '3', '4'].map((v) => ({ value: v, label: `${v} ${v === '1' ? 'decimal' : 'decimals'}` }))]} />
            <Toggle label="Keep title (accessible name)" bind:checked={s.keepTitle} />
          </div>
          {#if opt && 'error' in opt}
            <div class="card p-5 text-fg-2" role="status">{opt.error}</div>
          {:else}
            <ResultCard tone="primary" label={optName} value={fmtBytes(optBytes)} copy={null}
              sub={optBytes < bytes ? `${fmtPercent(1 - optBytes / bytes, 1)} smaller than ${fmtBytes(bytes)}` : `Already compact (${fmtBytes(bytes)})`}>
              <div class="flex flex-wrap gap-2 mt-3">
                <button type="button" class="btn btn-primary" onclick={() => downloadText(optOut, optName, 'image/svg+xml')}><span class="text-[18px] flex">{@html iDownload}</span>Download SVG</button>
                <CopyButton text={optOut} label="Copy SVG" />
              </div>
            </ResultCard>
            <div class="card p-3 grid place-items-center min-h-32" style:background={checker}>
              {#if optUrl}<img bind:this={optImg} alt="Preview of the optimised SVG" class="max-w-full max-h-64 h-auto" />{/if}
            </div>
            <div>
              <label class="label" for="{uid}-out">Optimised SVG</label>
              <textarea id="{uid}-out" class="input font-mono text-xs" rows="6" readonly spellcheck="false" value={optOut}></textarea>
            </div>
            <p class="hint">Removed: comments, metadata, descriptions{s.keepTitle ? '' : ', titles'}, editor data (Inkscape, Sodipodi, Sketch), empty groups, extra whitespace{Number(s.precision) >= 0 ? ', extra decimals' : ''}, and anything that could run code.</p>
          {/if}
        {:else}
          <div class="card p-5 grid gap-4 sm:grid-cols-2 items-start">
            <Select label="Size" bind:value={s.scale} options={[...['1', '2', '3', '4'].map((v) => ({ value: v, label: `${v}× (${dims(info.size.w * Number(v), info.size.h * Number(v))})` })), { value: 'width', label: 'Set a width' }]} />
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
        {/if}
      {/if}
    </div>
  </div>
</div>
