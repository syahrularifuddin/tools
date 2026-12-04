<script lang="ts">
  import { onMount } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmt, fmtInt } from '../../lib/num';
  import { intrinsicSize, parseSvg, svgDataUrl, walk } from './parse';
  import type InspectPanel from './Inspect.svelte';
  import type OptimizePanel from './Optimize.svelte';
  import type PngPanel from './Png.svelte';

  type Mode = 'view' | 'inspect' | 'optimize' | 'png';
  // `mode` set = preset page (svg-optimizer, svg-inspector, svg-to-png) locked to one panel.
  let { slug, mode: fixed = '' }: { slug: string; mode?: string } = $props();

  const s = toolState(slug, {
    tab: 'view', zoom: 'fit', bg: 'checker',
    precision: '2', keepTitle: false,
    scale: '2', width: '1024', pngBg: 'transparent', pngColor: '#ffffff',
  });
  const mode = $derived((fixed || s.tab) as Mode);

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

  // File and image helpers load after the page; until then the sizes show without "· 1.2 kB".
  let F = $state.raw<typeof import('../../lib/files') | null>(null);
  let M = $state.raw<typeof import('../../lib/media') | null>(null);
  onMount(() => { void Promise.all([import('../../lib/files'), import('../../lib/media')]).then(([f, m]) => { F = f; M = m; }); });
  const size = (n: number) => (F ? ` · ${F.fmtBytes(n)}` : '');

  async function open(files: File[]) {
    const f = files[0];
    fileError = '';
    const { fmtBytes, readText } = F ?? await import('../../lib/files');
    if (f.size > 10_000_000) { fileError = `That file is ${fmtBytes(f.size)}; SVGs up to 10 MB can be opened here.`; return; }
    source = await readText(f);
    fileName = f.name;
  }

  const parsed = $derived(parseSvg(source));
  const error = $derived('error' in parsed ? parsed.error : '');
  const svg = $derived('error' in parsed ? null : parsed.svg);
  const info = $derived(svg ? { size: intrinsicSize(svg), total: [...walk([svg])].length } : null);
  const bytes = $derived(new TextEncoder().encode(source).length);
  // Images render only after mount (once lib/media is in): a server-rendered <img> carries inline load handlers that the CSP blocks.
  const svgUrl = $derived(error || !M ? '' : svgDataUrl(source));

  // Previews use data: URLs set through lib/media (an <img> never runs SVG scripts or loads external files).
  // ponytail: data: instead of BlobImg because the privacy test counts blob: loads after upload as new requests.
  // (bind:this + $effect, not a use: action: actions add runtime to the shared core chunk on every page.)
  let viewImg = $state<HTMLImageElement | null>(null);
  $effect(() => { if (viewImg) M?.setLocalSrc(viewImg, svgUrl || null); });

  // The Inspect, Optimise and PNG panels load when first shown, keeping them off the first page load.
  let Inspect = $state.raw<typeof InspectPanel | null>(null);
  let Optimize = $state.raw<typeof OptimizePanel | null>(null);
  let Png = $state.raw<typeof PngPanel | null>(null);
  let panelErr = $state('');
  const failed = () => (panelErr = 'Part of this tool failed to load. Reload the page and try again.');
  $effect(() => {
    if (mode === 'inspect' && !Inspect) import('./Inspect.svelte').then((m) => (Inspect = m.default)).catch(failed);
    else if (mode === 'optimize' && !Optimize) import('./Optimize.svelte').then((m) => (Optimize = m.default)).catch(failed);
    else if (mode === 'png' && !Png) import('./Png.svelte').then((m) => (Png = m.default)).catch(failed);
  });
  const dims = (w: number, h: number) => `${fmt(w, { max: 2 })} × ${fmt(h, { max: 2 })}`;

  // Viewer
  const zoom = $derived(s.zoom === 'fit' ? null : Number(s.zoom));
  const checker = 'repeating-conic-gradient(var(--color-subtle) 0 25%, var(--color-surface) 0 50%) 0 0 / 16px 16px';
  const stage = (bg: string) => (bg === 'white' ? '#ffffff' : bg === 'black' ? '#000000' : checker);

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
      hint={fileName ? `${fileName}${size(bytes)}` : `Sample icon${size(bytes)}. Paste your own SVG here or open a file.`} />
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
            <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
            <div class="rounded-md border border-line overflow-auto max-h-[32rem] p-3" tabindex="0" role="region" aria-label="Preview" style:background={stage(s.bg)}>
              <div class={zoom ? 'max-w-none' : 'min-h-80'} style:width={zoom ? `${info.size.w * zoom}px` : null}>
                {#if svgUrl}<img bind:this={viewImg} alt="Preview of {fileName || 'the SVG'}" class={zoom ? 'w-full h-auto' : 'w-full h-80 object-contain'} />{/if}
              </div>
            </div>
            <p class="text-sm text-fg-2" aria-live="polite">
              <strong class="text-fg">{dims(info.size.w, info.size.h)} px</strong>
              {info.size.from === 'viewBox' ? '(from the viewBox)' : info.size.from === 'default' ? '(no size set; browsers use 300 × 150)' : ''}
              · {fmtInt(info.total)} elements{size(bytes)}{fileName ? ` · ${fileName}` : ''}
            </p>
          </div>
        {:else if mode === 'inspect' && Inspect && svg}
          <Inspect {svg} {bytes} {fileName} />
        {:else if mode === 'optimize' && Optimize}
          <Optimize {source} {bytes} {fileName} {s} {checker} />
        {:else if mode === 'png' && Png && !('error' in parsed)}
          <Png nodes={parsed.nodes} size={info.size} {fileName} {s} {checker} />
        {:else}
          <div class="card p-5 text-fg-2" role="status">{panelErr || 'Loading…'}</div>
        {/if}
      {/if}
    </div>
  </div>
</div>
