<script lang="ts">
  import { onDestroy } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt } from '../../lib/num';
  import { FontError, drawable, hexCp, em, weightName, fontFaceCss, ratios, type FontInfo, type Measured } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { text: 'The quick brown fox jumps over the lazy dog. 0123456789', size: '40', system: 'system-ui' });

  const SYSTEM = ['system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'serif', 'sans-serif', 'monospace', 'cursive',
    'Georgia', 'Times New Roman', 'Palatino', 'Arial', 'Helvetica', 'Verdana', 'Trebuchet MS', 'Courier New'];
  const GENERIC = /^(ui-|system-ui|serif|sans-serif|monospace|cursive|fantasy)/;

  interface Loaded { info: FontInfo; family: string; face: FontFace; file: string; size: string }
  let loaded = $state<Loaded | null>(null);
  let error = $state('');
  let busy = $state(false);
  let limit = $state(400);
  let n = 0;

  const size = $derived(parseNum(s.size));
  const sizeOk = $derived(size >= 6 && size <= 300);
  const family = $derived(loaded ? `"${loaded.family}"` : GENERIC.test(s.system) ? s.system : `"${s.system}"`);
  const label = $derived(loaded ? loaded.info.names.fullName ?? loaded.info.names.family ?? loaded.file : s.system);

  function unload() {
    if (loaded) document.fonts.delete(loaded.face);
    loaded = null;
    limit = 400;
  }
  onDestroy(unload);

  async function open(files: File[]) {
    const f = files[0];
    if (!f) return;
    error = '';
    // The reader and byte formatting load with the first file.
    const [{ parseFont }, { fmtBytes }] = await Promise.all([import('./parse'), import('../../lib/files')]);
    if (f.size > 30 * 1024 * 1024) { error = `${f.name} is ${fmtBytes(f.size)}; fonts up to 30 MB are supported.`; return; }
    busy = true;
    try {
      const buf = await f.arrayBuffer();
      const info = await parseFont(new Uint8Array(buf));
      const name = `ht-inspect-${++n}`;
      const face = new FontFace(name, buf);
      await face.load().catch(() => { throw new FontError('Your browser could not load this font, so it may be damaged.'); });
      unload();
      document.fonts.add(face);
      loaded = { info, family: name, face, file: f.name, size: fmtBytes(f.size) };
    } catch (e) {
      error = e instanceof FontError ? `${f.name}: ${e.message}` : `${f.name} could not be read.`;
    } finally { busy = false; }
  }

  // Measured in this browser with canvas text metrics at 100 px, for system fonts and opened files alike.
  let measured = $state<Measured | null>(null);
  $effect(() => {
    const fam = family, text = s.text || 'Hamburgefonstiv';
    const font = `100px ${fam}`;
    let live = true;
    document.fonts.load(font).catch(() => []).then(() => {
      if (!live) return;
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
      ctx.font = font;
      const x = ctx.measureText('x'), H = ctx.measureText('H'), t = ctx.measureText(text);
      measured = ratios({ ascent: x.fontBoundingBoxAscent, descent: x.fontBoundingBoxDescent, x: x.actualBoundingBoxAscent, cap: H.actualBoundingBoxAscent, width: t.width, chars: [...text].length }, 100);
    });
    return () => { live = false; };
  });

  const info = $derived(loaded?.info);
  const glyphs = $derived(info ? info.codePoints.filter(drawable) : []);
  const upm = $derived(info?.unitsPerEm);
  const rows = $derived(info ? ([
    ['Family', info.names.typoFamily ?? info.names.family],
    ['Style', info.names.typoSubfamily ?? info.names.subfamily],
    ['Full name', info.names.fullName],
    ['PostScript name', info.names.postscript],
    ['Version', info.names.version],
    ['Designer', info.names.designer],
    ['Manufacturer', info.names.manufacturer],
    ['Weight class', info.weightClass ? `${info.weightClass} ${weightName(info.weightClass)}`.trim() : undefined],
    ['Units per em', upm ? fmtInt(upm) : undefined],
    ['Glyphs', info.numGlyphs !== undefined ? fmtInt(info.numGlyphs) : undefined],
    ['Characters mapped', info.codePoints.length ? fmtInt(info.codePoints.length) : undefined],
    ['Ascender (hhea)', info.ascender !== undefined ? `${info.ascender} · ${em(info.ascender, upm)}` : undefined],
    ['Descender (hhea)', info.descender !== undefined ? `${info.descender} · ${em(info.descender, upm)}` : undefined],
    ['Line gap (hhea)', info.lineGap !== undefined ? `${info.lineGap} · ${em(info.lineGap, upm)}` : undefined],
    ['Typo ascender / descender', info.typoAscender !== undefined ? `${info.typoAscender} / ${info.typoDescender}` : undefined],
    ['Win ascent / descent', info.winAscent !== undefined ? `${info.winAscent} / ${info.winDescent}` : undefined],
    ['x-height (OS/2)', info.xHeight ? `${info.xHeight} · ${em(info.xHeight, upm)}` : undefined],
    ['Cap height (OS/2)', info.capHeight ? `${info.capHeight} · ${em(info.capHeight, upm)}` : undefined],
    ['Tables', info.tables.join(', ')],
    ['Copyright', info.names.copyright],
  ] as [string, string | undefined][]).filter((r): r is [string, string] => !!r[1]) : []);
  const ext = $derived(loaded ? loaded.file : '');
  const faceCss = $derived(loaded ? fontFaceCss(info?.names.typoFamily ?? info?.names.family ?? 'My Font', ext, loaded.info.format, info?.weightClass ?? 400, info?.italic ?? false) : '');
  const r2 = (v: number) => `${Number(v.toFixed(3))} em`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="Font file" accept=".ttf,.otf,.ttc,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2" hint="TTF, OTF, WOFF or WOFF2" onfiles={open} />
    {#if busy}<p class="hint" role="status">Reading the font…</p>{/if}
    {#if error}<p class="hint-error" role="status">{error}</p>{/if}
    {#if loaded}
      <div class="flex items-center justify-between gap-3 rounded-md bg-subtle px-3 py-2 text-sm">
        <span class="min-w-0 truncate"><strong>{loaded.file}</strong> · {loaded.size}</span>
        <button type="button" class="btn btn-ghost btn-sm shrink-0" onclick={unload}>Use a system font</button>
      </div>
    {:else}
      <Select label="System font" bind:value={s.system} options={SYSTEM} hint="Shown until you open a font file." />
    {/if}
    <TextField label="Sample text" bind:value={s.text} rows={3} />
    <NumberInput label="Size" bind:value={s.size} suffix="px" min={6} max={300} />
  </div>

  <div class="grid gap-4 min-w-0">
    <ResultCard tone="primary" size="md" label={loaded ? 'Font' : 'System font'} value={label} copy={label}
      sub={info && info.format !== 'woff2' ? `${info.format.toUpperCase()} · ${fmtInt(info.numGlyphs ?? 0)} glyphs · ${fmtInt(info.codePoints.length)} characters` : loaded ? 'WOFF2' : 'Open a font file to read its tables'} />
    {#if loaded?.info.format === 'woff2'}
      <p class="card p-4 text-sm text-fg-2">WOFF2 files are Brotli-compressed, so their name and metric tables aren't read here. The specimen and the measured metrics below come from your browser rendering the font.</p>
    {/if}

    <section class="card p-5 grid gap-3 min-w-0" aria-labelledby="spec-h">
      <h2 id="spec-h" class="text-sm font-semibold">Specimen</h2>
      {#if sizeOk}
        <p class="break-words leading-tight" style:font-family={family} style:font-size="{size}px">{s.text || 'Hamburgefonstiv'}</p>
      {:else}
        <p class="text-fg-2" role="status">Choose a size from 6 to 300 px.</p>
      {/if}
      <div class="grid gap-1 border-t border-line pt-3 overflow-hidden">
        {#each [12, 16, 24, 36, 48] as px (px)}
          <p class="flex items-baseline gap-3 whitespace-nowrap overflow-hidden"><span class="w-10 shrink-0 text-xs text-fg-3">{px}px</span><span style:font-family={family} style:font-size="{px}px">{s.text || 'Hamburgefonstiv'}</span></p>
        {/each}
      </div>
    </section>

    {#if measured}
      <section class="card p-5 min-w-0" aria-labelledby="meas-h">
        <h2 id="meas-h" class="text-sm font-semibold mb-2">Measured in your browser</h2>
        <dl class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          {#each [['x-height', measured.xHeight], ['Cap height', measured.capHeight], ['Ascent', measured.ascent], ['Descent', measured.descent], ['Average width', measured.avgWidth]] as [k, v] (k)}
            <div><dt class="text-fg-3 text-xs">{k}</dt><dd class="font-mono">{r2(v as number)}</dd></div>
          {/each}
        </dl>
      </section>
    {/if}

    {#if rows.length}
      <section class="card min-w-0" aria-labelledby="meta-h">
        <h2 id="meta-h" class="text-sm font-semibold px-5 pt-4 pb-2">Font tables</h2>
        <dl class="divide-y divide-line text-sm">
          {#each rows as [k, v] (k)}
            <div class="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-5 py-2"><dt class="text-fg-2">{k}</dt><dd class="break-words">{v}</dd></div>
          {/each}
        </dl>
      </section>
    {/if}

    {#if glyphs.length}
      <section class="card p-5 min-w-0" aria-labelledby="gl-h">
        <h2 id="gl-h" class="text-sm font-semibold mb-3">Characters ({fmtInt(glyphs.length)})</h2>
        <ul class="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-1">
          {#each glyphs.slice(0, limit) as cp (cp)}
            <li class="grid place-items-center rounded-md border border-line py-1" title={hexCp(cp)}>
              <span class="text-2xl leading-tight" style:font-family={family}>{String.fromCodePoint(cp)}</span>
              <span class="text-[10px] text-fg-3 font-mono">{hexCp(cp)}</span>
            </li>
          {/each}
        </ul>
        {#if glyphs.length > limit}
          <button type="button" class="btn btn-secondary btn-sm mt-3" onclick={() => (limit += 400)}>Show {fmtInt(Math.min(400, glyphs.length - limit))} more</button>
        {/if}
      </section>
    {/if}

    {#if faceCss}<CodeOut title="@font-face" code={faceCss} />{/if}
  </div>
</div>
