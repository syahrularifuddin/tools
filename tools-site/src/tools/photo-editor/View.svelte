<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import TextField from '../../components/TextField.svelte';
  import Field from '../../components/Field.svelte';
  import Range from '../image-convert/Range.svelte';
  import { fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { latestWorker } from '../../lib/worker';
  import { iDownload, iTrash, iX } from '../../lib/icons';
  import { openImage, render, encode, type Source } from '../image-convert/image';
  import { ACCEPT, outName } from '../image-convert/formats';
  import { previewSize, toImageData, errText } from '../image-effects/canvas';
  import { EFFECTS, specOf, type Params } from '../image-effects/effects';
  import type { Img, Rect } from '../image-effects/ops';
  import { parseRatio } from '../image-transform/logic';
  import { HANDLES, dragRect, fitRatio, type Handle } from '../image-crop/logic';
  import {
    ADJUST, blankDoc, oriented, toSource, rotateDoc, flipDoc, bbox, hitTest, moveObj, resizeObj, shapeAt, pixelSteps,
    history, commit, endGesture, undo, redo, exportFormat, summary, kindName, type AdjKey, type Doc, type Kind, type Obj,
  } from './logic';
  import { drawObjects } from './paint';
  import type { Req } from './worker';
  import type { State } from './state';

  let { s, initial = [] }: { s: State; initial?: File[] } = $props();

  const worker = () => latestWorker<Req, Img>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
  const runPreview = worker(), runFull = worker();

  let file = $state<File | null>(null);
  let src = $state.raw<Source | null>(null);
  let h = $state.raw(history(blankDoc()));
  /** The document while a pointer drag is in progress (committed on release). */
  let draft = $state.raw<Doc | null>(null);
  const doc = $derived(draft ?? h.present);
  let tab = $state('adjust');
  let selId = $state<number | null>(null);
  let error = $state('');
  let shown = $state.raw<{ img: Img; view: Rect } | null>(null);
  let out = $state.raw<{ blob: Blob; name: string; w: number; h: number } | null>(null);
  let rendering = $state(false);
  let stage = $state<HTMLDivElement>();
  let canvas = $state<HTMLCanvasElement>();
  let nextId = 1;

  const W = $derived(src?.width ?? 1), H = $derived(src?.height ?? 1), long = $derived(Math.max(W, H));
  const O = $derived(oriented(W, H, doc.rot));
  const k = $derived(previewSize(W, H).k);
  const cropping = $derived(tab === 'crop');
  const cropRect = $derived(doc.crop ?? { x: 0, y: 0, w: O.w, h: O.h });
  const ratio = $derived(s.ratio === 'free' ? null : parseRatio(s.ratio));
  const selIdx = $derived(doc.objects.findIndex((o) => o.id === selId));
  const sel = $derived(selIdx >= 0 ? doc.objects[selIdx] : null);
  /** Part of the oriented image on screen (image px). */
  const vw = $derived(shown?.view ?? { x: 0, y: 0, w: O.w, h: O.h });

  async function open(files: File[]) {
    const f = files[0];
    file = f; src = null; shown = null; out = null; error = ''; draft = null; selId = null;
    h = history(blankDoc());
    try {
      const next = await openImage(f);
      if (file !== f) { next.close(); return; }
      src = next;
    } catch (e) { if (file === f) error = errText(e, 'This image could not be opened.'); }
  }
  $effect(() => { const cur = src; return () => cur?.close(); });
  // svelte-ignore state_referenced_locally
  if (initial.length) open(initial);

  const commitDoc = (d: Doc, key = '') => { h = commit(h, d, key); };
  const doUndo = () => { draft = null; h = undo(h); };
  const doRedo = () => { draft = null; h = redo(h); };

  // Preview base: the whole photo turned and flipped, downscaled. Only geometry re-renders it.
  const rot = $derived(doc.rot), fH = $derived(doc.flipH), fV = $derived(doc.flipV);
  const base = $derived.by(() => {
    const sr = src;
    if (!sr) return null;
    const c = render(sr, { width: Math.max(1, Math.round(sr.width * k)), height: Math.max(1, Math.round(sr.height * k)), rotate: rot, flipH: fH, flipV: fV });
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
    c.width = 0;
    return d;
  });

  // Pixel work in the worker. Keyed on a string so moving a shape doesn't re-run it.
  const job = $derived(JSON.stringify({ steps: pixelSteps(doc), crop: cropping ? null : doc.crop }));
  $effect(() => {
    const b = base, kk = k, { steps, crop } = JSON.parse(job) as { steps: ReturnType<typeof pixelSteps>; crop: Rect | null };
    if (!b) return;
    const o = oriented(W, H, rot), view = crop ?? { x: 0, y: 0, w: o.w, h: o.h };
    if (!steps.length && !crop) { shown = { img: b, view }; return; }
    const pc = crop && { x: crop.x * kk, y: crop.y * kk, w: crop.w * kk, h: crop.h * kk };
    runPreview({ img: b, crop: pc, steps, k: kk }).then((img) => (shown = { img, view }), (e: Error) => {
      if (e.message !== 'superseded') error = 'The preview failed. Try a smaller image.';
    });
  });

  // Draw the preview pixels, then the annotations on top.
  $effect(() => {
    const sh = shown, objs = doc.objects, c = canvas;
    if (!sh || !c) return;
    c.width = sh.img.width; c.height = sh.img.height;
    const ctx = c.getContext('2d')!;
    ctx.putImageData(toImageData(sh.img), 0, 0);
    drawObjects(ctx, objs, sh.img.width / sh.view.w, sh.view.x, sh.view.y);
  });

  // Full-size export shortly after the document stops changing.
  $effect(() => {
    const sr = src, f = file, d = h.present, choice = s.format, q = Number(s.quality);
    if (!sr || !f) return;
    rendering = true;
    let live = true;
    const t = setTimeout(async () => {
      let cv: HTMLCanvasElement | null = null;
      try {
        const fmt = exportFormat(choice, sr.format);
        const o = oriented(sr.width, sr.height, d.rot), c = d.crop ?? { x: 0, y: 0, w: o.w, h: o.h };
        const sc = toSource(c, sr.width, sr.height, d);
        cv = render(sr, { crop: sc, width: sc.w, height: sc.h, rotate: d.rot, flipH: d.flipH, flipV: d.flipV, background: fmt === 'jpeg' ? '#ffffff' : null });
        const ctx = cv.getContext('2d')!, steps = pixelSteps(d);
        if (steps.length) ctx.putImageData(toImageData(await runFull({ img: ctx.getImageData(0, 0, cv.width, cv.height), crop: null, steps, k: 1 })), 0, 0);
        drawObjects(ctx, d.objects, 1, c.x, c.y);
        const [w, hh] = [cv.width, cv.height];
        const blob = await encode(cv, fmt, Math.min(100, Math.max(1, q || 90)) / 100);
        if (live) { out = { blob, name: outName(f.name, fmt, '-edited'), w, h: hh }; error = ''; }
      } catch (e) {
        if (live && !(e instanceof Error && e.message === 'superseded')) error = errText(e, 'Saving the full-size image failed.');
      } finally { if (cv) cv.width = 0; }
      if (live) rendering = false;
    }, 500);
    return () => { live = false; clearTimeout(t); };
  });

  /* ---------- Adjust and filter ---------- */
  const setAdj = (key: AdjKey, v: number) => commitDoc({ ...h.present, adj: { ...h.present.adj, [key]: v } }, `adj-${key}`);
  const defaults = (id: string): Params => Object.fromEntries(specOf(id).params.map((p) => [p.key, p.def]));
  const setFilter = (id: string) => commitDoc({ ...h.present, filter: id, params: id ? defaults(id) : {}, strength: 100 });
  const setParam = (key: string, v: number | string) => commitDoc({ ...h.present, params: { ...h.present.params, [key]: v } }, `fp-${key}`);
  const param = (key: string, def: number | string) => doc.params[key] ?? def;
  const filterSpec = $derived(doc.filter ? specOf(doc.filter) : null);
  const ended = () => { h = endGesture(h); };

  /* ---------- Crop, rotate, flip ---------- */
  const turn = (dir: 1 | -1) => commitDoc(rotateDoc(h.present, W, H, dir));
  const flip = (axis: 'h' | 'v') => commitDoc(flipDoc(h.present, W, H, axis));
  function setRatio(v: string) {
    s.ratio = v;
    const r = v === 'free' ? null : parseRatio(v);
    if (r) commitDoc({ ...h.present, crop: fitRatio(cropRect, r, O.w, O.h) });
  }
  let cdrag: { handle: Handle; x: number; y: number; start: Rect; k: number } | null = null;
  function cdown(e: PointerEvent, handle: Handle) {
    e.preventDefault(); e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    cdrag = { handle, x: e.clientX, y: e.clientY, start: { ...cropRect }, k: O.w / (stage?.clientWidth || O.w) };
  }
  function cmove(e: PointerEvent) {
    const g = cdrag;
    if (g) draft = { ...h.present, crop: dragRect(g.start, g.handle, (e.clientX - g.x) * g.k, (e.clientY - g.y) * g.k, O.w, O.h, ratio) };
  }
  function cup() { if (cdrag && draft) commitDoc(draft); draft = null; cdrag = null; }
  function cropKey(e: KeyboardEvent) {
    const d = arrow(e);
    if (!d) return;
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    commitDoc({ ...h.present, crop: dragRect(cropRect, e.altKey ? 'se' : 'move', d[0] * step, d[1] * step, O.w, O.h, ratio) }, 'crop-key');
  }
  const arrow = (e: KeyboardEvent) => ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];

  /* ---------- Draw ---------- */
  const widthPx = (v: number) => Math.max(1, (v * long) / 400);
  const sizePx = (v: number) => Math.max(4, (v * long) / 100);
  const kind = $derived<Kind | 'select'>(sel?.kind ?? (s.tool as Kind | 'select'));
  function newObj(kind: Kind, pts: number[]): Obj {
    return { id: nextId++, kind, pts, color: s.color, width: widthPx(Number(s.width)), fill: s.fill, text: s.text.trim() ? s.text : 'Text', size: sizePx(Number(s.size)), font: s.font };
  }
  const addObj = (o: Obj) => { commitDoc({ ...h.present, objects: [...h.present.objects, o] }); if (o.kind !== 'pen') selId = o.id; };
  function addAtCentre() {
    const t = s.tool as Kind;
    addObj(newObj(t, shapeAt(t, vw.x + vw.w / 2, vw.y + vw.h / 2, Math.min(vw.w, vw.h) / 3)));
  }
  const updateSel = (patch: Partial<Obj>, key: string) => {
    if (!sel) return;
    const id = sel.id;
    commitDoc({ ...h.present, objects: h.present.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)) }, `${key}-${id}`);
  };
  const removeObj = (id: number) => { commitDoc({ ...h.present, objects: h.present.objects.filter((o) => o.id !== id) }); if (selId === id) selId = null; };
  function setTool(v: string) { s.tool = v; if (v !== 'select') selId = null; }

  // Style controls edit the selected object, and set the style for new ones.
  const color = () => sel?.color ?? s.color;
  const setColor = (v: string) => { s.color = v; updateSel({ color: v }, 'color'); };
  const lineWidth = () => (sel ? Math.max(1, Math.round((sel.width * 400) / long)) : Number(s.width));
  const setWidth = (v: number) => { s.width = v; updateSel({ width: widthPx(v) }, 'width'); };
  const fill = () => sel?.fill ?? s.fill;
  const setFill = (v: boolean) => { s.fill = v; updateSel({ fill: v }, 'fill'); };
  const words = () => sel?.text ?? s.text;
  const setWords = (v: string) => { s.text = v; updateSel({ text: v }, 'text'); };
  const textSize = () => (sel ? Math.max(1, Math.round((sel.size * 100) / long)) : Number(s.size));
  const setSize = (v: number) => { s.size = v; updateSel({ size: sizePx(v) }, 'size'); };
  const font = () => sel?.font ?? s.font;
  const setFont = (v: string) => { s.font = v; updateSel({ font: v }, 'font'); };

  // Pointer: map screen px to oriented image px through what is on screen.
  const toImg = (e: PointerEvent) => {
    const r = stage!.getBoundingClientRect();
    return { x: vw.x + ((e.clientX - r.left) / r.width) * vw.w, y: vw.y + ((e.clientY - r.top) / r.height) * vw.h };
  };
  const tol = () => (6 * vw.w) / (stage?.clientWidth || vw.w);
  let drag: { mode: 'move' | 'draw'; x: number; y: number; start: Doc; obj: Obj; moved: boolean } | null = null;
  function down(e: PointerEvent) {
    if (tab !== 'draw' || !src || e.button > 0) return;
    e.preventDefault();
    stage!.focus();
    stage!.setPointerCapture(e.pointerId);
    const p = toImg(e), d = h.present;
    if (s.tool === 'select') {
      const i = hitTest(d.objects, p.x, p.y, tol());
      selId = i >= 0 ? d.objects[i].id : null;
      if (i >= 0) drag = { mode: 'move', ...p, start: d, obj: d.objects[i], moved: false };
      return;
    }
    const t = s.tool as Kind;
    if (t === 'text') { addObj(newObj(t, [p.x, p.y])); return; }
    selId = null;
    drag = { mode: 'draw', ...p, start: d, obj: newObj(t, t === 'pen' ? [p.x, p.y] : [p.x, p.y, p.x, p.y]), moved: false };
    draft = { ...d, objects: [...d.objects, drag.obj] };
  }
  function move(e: PointerEvent) {
    const g = drag;
    if (!g) return;
    const p = toImg(e);
    g.moved ||= Math.hypot(p.x - g.x, p.y - g.y) > tol() / 2;
    if (!g.moved) return;
    const d = g.start;
    if (g.mode === 'move') {
      draft = { ...d, objects: d.objects.map((o) => (o.id === g.obj.id ? moveObj(o, p.x - g.x, p.y - g.y) : o)) };
      return;
    }
    const pts = g.obj.kind === 'pen' ? [...g.obj.pts, p.x, p.y] : [g.x, g.y, p.x, p.y];
    g.obj = { ...g.obj, pts };
    draft = { ...d, objects: [...d.objects, g.obj] };
  }
  function up() {
    const g = drag;
    drag = null;
    if (!g) return;
    if (g.mode === 'move') { if (g.moved && draft) commitDoc(draft); draft = null; return; }
    draft = null;
    // A tap without a drag places a shape of the default size.
    const o = g.moved || g.obj.kind === 'pen' ? g.obj : { ...g.obj, pts: shapeAt(g.obj.kind, g.x, g.y, Math.min(vw.w, vw.h) / 4) };
    addObj(o);
  }
  // Keyboard on the canvas or a layer row: arrows move, Alt + arrows resize, Delete removes, Escape deselects.
  function objKey(e: KeyboardEvent) {
    if (!sel) return;
    if (e.key === 'Escape') { selId = null; return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeObj(sel.id); return; }
    const d = arrow(e);
    if (!d) return;
    e.preventDefault();
    const step = Math.max(1, Math.round(long / 200)) * (e.shiftKey ? 5 : 1), id = sel.id;
    const f = (o: Obj) => (e.altKey ? resizeObj(o, d[0] * step, d[1] * step) : moveObj(o, d[0] * step, d[1] * step));
    commitDoc({ ...h.present, objects: h.present.objects.map((o) => (o.id === id ? f(o) : o)) }, `key-${id}`);
  }
  function onkey(e: KeyboardEvent) {
    if (!src || !(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    const t = e.target as HTMLElement;
    if (t.tagName === 'TEXTAREA' || t.isContentEditable || (t instanceof HTMLInputElement && /^(text|search|number|email|url|tel)$/.test(t.type))) return;
    e.preventDefault();
    if (key === 'y' || e.shiftKey) doRedo(); else doUndo();
  }

  const label = (o: Obj) => (o.kind === 'text' ? `Text “${o.text.split('\n')[0].slice(0, 24)}”` : kindName(o.kind)[0].toUpperCase() + kindName(o.kind).slice(1));
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  const box = $derived(sel && !cropping ? bbox(sel) : null);
  const edits = $derived(summary(h.present, W, H, filterSpec?.name));
  const TOOLS = [
    { value: 'select', label: 'Move' }, { value: 'pen', label: 'Pen' }, { value: 'rect', label: 'Rectangle' }, { value: 'ellipse', label: 'Ellipse' },
    { value: 'line', label: 'Line' }, { value: 'arrow', label: 'Arrow' }, { value: 'text', label: 'Text' },
  ];
  const cursor: Record<string, string> = { n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', ne: 'nesw-resize', sw: 'nesw-resize', nw: 'nwse-resize', se: 'nwse-resize' };
  const hpos = (x: string) => `${x.includes('n') ? 'top:0;' : x.includes('s') ? 'top:100%;' : 'top:50%;'}${x.includes('w') ? 'left:0;' : x.includes('e') ? 'left:100%;' : 'left:50%;'}`;
</script>

<svelte:window onkeydown={onkey} />

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Image" accept={ACCEPT} onfiles={open} compact={!!file} hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG, up to 50 megapixels." />
    {#if error && !src}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if src && shown}
      <div class="card p-3 grid gap-3 min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" class="btn btn-secondary btn-sm" disabled={!h.past.length} onclick={doUndo} aria-keyshortcuts="Control+Z Meta+Z">Undo</button>
          <button type="button" class="btn btn-secondary btn-sm" disabled={!h.future.length} onclick={doRedo} aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z">Redo</button>
          <button type="button" class="btn btn-ghost btn-sm" disabled={!edits.length} onclick={() => { selId = null; commitDoc(blankDoc()); }}>Revert all</button>
          <span class="ml-auto text-xs text-fg-3">{cropping ? 'Whole photo' : 'Preview'}{k < 1 ? ` at ${Math.round(k * 100)} %` : ''}</span>
        </div>
        <div class="rounded-md overflow-hidden grid place-items-center bg-[repeating-conic-gradient(var(--color-line)_0_25%,var(--color-surface)_0_50%)] bg-[length:16px_16px] p-2">
          <!-- A drawing surface: role="application" so arrow keys reach it; the marks list in the panel is the plain-button route. -->
          <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
          <div bind:this={stage} tabindex="0" role="application"
            aria-label="Photo. {tab === 'draw' ? 'Draw with the pointer, or use Add and the arrow keys. ' : ''}{sel ? `Selected: ${label(sel)}. Arrow keys move it, Alt + arrows resize, Delete removes.` : ''}"
            class="relative select-none touch-none outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary {tab === 'draw' ? (s.tool === 'select' ? 'cursor-default' : 'cursor-crosshair') : ''}"
            style="width:min(100%, calc(65vh * {vw.w / vw.h}))"
            onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onkeydown={objKey}>
            <canvas bind:this={canvas} class="block w-full h-auto" aria-hidden="true"></canvas>
            {#if box}
              <div class="absolute pointer-events-none border-2 border-dashed border-primary" style="left:{pct(box.x - vw.x, vw.w)};top:{pct(box.y - vw.y, vw.h)};width:{pct(box.w, vw.w)};height:{pct(box.h, vw.h)};box-shadow:0 0 0 1px rgb(255 255 255 / 0.8)"></div>
            {/if}
            {#if cropping}
              <div role="slider" tabindex="0" aria-label="Crop area. Arrow keys move it, Shift moves 10 px, Alt + arrows resize."
                aria-valuetext="{cropRect.w} × {cropRect.h} at {cropRect.x}, {cropRect.y}" aria-valuenow={cropRect.x}
                class="absolute border-2 border-white cursor-move outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary"
                style="left:{pct(cropRect.x, O.w)};top:{pct(cropRect.y, O.h)};width:{pct(cropRect.w, O.w)};height:{pct(cropRect.h, O.h)};box-shadow:0 0 0 9999px rgb(0 0 0 / 0.5)"
                onpointerdown={(e) => cdown(e, 'move')} onpointermove={cmove} onpointerup={cup} onpointercancel={cup} onkeydown={cropKey}>
                {#each HANDLES as hd (hd)}
                  <span role="presentation" class="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow"
                    style="{hpos(hd)}cursor:{cursor[hd]}" onpointerdown={(e) => cdown(e, hd)} onpointermove={cmove} onpointerup={cup}></span>
                {/each}
              </div>
            {/if}
          </div>
        </div>
        {#if error}<p class="text-sm text-danger" role="status">{error}</p>{/if}
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Opening…</div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <Tabs label="Editing tools" id="pe" bind:value={tab} options={[{ value: 'crop', label: 'Crop' }, { value: 'adjust', label: 'Adjust' }, { value: 'filter', label: 'Filters' }, { value: 'draw', label: 'Draw' }]} />
      <div role="tabpanel" id="pe-panel" aria-labelledby="pe-{tab}" class="grid gap-4" onchange={ended}>
        {#if tab === 'crop'}
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-secondary btn-sm" disabled={!src} onclick={() => turn(-1)}>Rotate left</button>
            <button type="button" class="btn btn-secondary btn-sm" disabled={!src} onclick={() => turn(1)}>Rotate right</button>
            <button type="button" class="btn btn-secondary btn-sm" disabled={!src} onclick={() => flip('h')}>Flip horizontal</button>
            <button type="button" class="btn btn-secondary btn-sm" disabled={!src} onclick={() => flip('v')}>Flip vertical</button>
          </div>
          <Select label="Aspect ratio" bind:value={() => s.ratio, setRatio} options={[
            { value: 'free', label: 'Free' }, { value: '1:1', label: '1:1 square' }, { value: '4:3', label: '4:3' }, { value: '3:2', label: '3:2' },
            { value: '16:9', label: '16:9 wide' }, { value: '4:5', label: '4:5 portrait post' }, { value: '9:16', label: '9:16 story' },
          ]} />
          <p class="text-sm text-fg-2 tabular">Crop {cropRect.w} × {cropRect.h} of {O.w} × {O.h}. Drag the box or its handles, or focus it and use the arrow keys.</p>
          <button type="button" class="btn btn-ghost btn-sm justify-self-start" disabled={!doc.crop} onclick={() => commitDoc({ ...h.present, crop: null })}>Clear crop</button>
        {:else if tab === 'adjust'}
          {#each ADJUST as a (a.key)}
            <Range label={a.label} min={a.min} max={100} bind:value={() => doc.adj[a.key], (v) => setAdj(a.key, Number(v))} />
          {/each}
          <button type="button" class="btn btn-ghost btn-sm justify-self-start" disabled={ADJUST.every((a) => !doc.adj[a.key])}
            onclick={() => commitDoc({ ...h.present, adj: blankDoc().adj })}>Reset adjustments</button>
        {:else if tab === 'filter'}
          <Select label="Filter" bind:value={() => doc.filter, setFilter} options={[{ value: '', label: 'None' }, ...EFFECTS.map((e) => ({ value: e.id, label: e.name }))]} />
          {#if filterSpec}
            {#each filterSpec.params as p (`${filterSpec.id}_${p.key}`)}
              {#if p.kind === 'select'}
                <Select label={p.label} hint={p.hint} options={p.options} bind:value={() => String(param(p.key, p.def)), (v) => setParam(p.key, v)} />
              {:else if p.kind === 'color'}
                <Field label={p.label} hint={p.hint}>
                  {#snippet children({ id: fid, describedby })}
                    <input id={fid} type="color" aria-describedby={describedby} bind:value={() => String(param(p.key, p.def)), (v) => setParam(p.key, v)}
                      class="h-11 w-20 rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" />
                  {/snippet}
                </Field>
              {:else}
                <Range label={p.label} hint={p.hint} min={p.min} max={p.max} step={p.step ?? 1} suffix={p.suffix ?? ''}
                  bind:value={() => Number(param(p.key, p.def)), (v) => setParam(p.key, Number(v))} />
              {/if}
            {/each}
            <Range label="Strength" suffix=" %" bind:value={() => doc.strength, (v) => commitDoc({ ...h.present, strength: Number(v) }, 'strength')} />
          {:else}
            <p class="text-sm text-fg-2">Pick a filter: film looks, black and white, duotone, sketch, blur and more. It runs after the adjustments.</p>
          {/if}
        {:else}
          <Segmented label="Tool" bind:value={() => s.tool, setTool} options={TOOLS} />
          {#if s.tool === 'pen'}
            <p class="text-sm text-fg-2">Drag on the photo to draw.</p>
          {:else if s.tool === 'select'}
            <p class="text-sm text-fg-2">Click a shape or text to select it, then drag it, or use the arrow keys.</p>
          {:else}
            <button type="button" class="btn btn-secondary btn-sm justify-self-start" disabled={!src} onclick={addAtCentre}>Add {kindName(s.tool as Kind)}</button>
          {/if}
          {#if kind !== 'select'}
            <p class="text-[13px] font-medium text-fg-2">{sel ? `Selected: ${label(sel)}` : 'Style for new marks'}</p>
            <Field label="Colour">
              {#snippet children({ id, describedby })}
                <div class="flex items-center gap-3">
                  <input {id} type="color" aria-describedby={describedby} bind:value={color, setColor} class="h-11 w-20 rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" />
                  <span class="tabular text-sm text-fg-2">{color()}</span>
                </div>
              {/snippet}
            </Field>
            {#if kind === 'text'}
              <TextField label="Your text" rows={2} bind:value={words, setWords} />
              <Range label="Text size" min={1} max={30} suffix=" %" hint="Share of the photo's longer side." bind:value={textSize, (v) => setSize(Number(v))} />
              <Select label="Font" bind:value={font, setFont} options={[{ value: 'sans', label: 'Sans serif' }, { value: 'serif', label: 'Serif' }, { value: 'mono', label: 'Monospace' }, { value: 'rounded', label: 'Rounded' }]} />
              <Toggle label="Outline" bind:checked={fill, setFill} />
            {:else}
              <Range label="Line width" min={1} max={20} hint="Relative to the photo: 4 is 1 % of the longer side." bind:value={lineWidth, (v) => setWidth(Number(v))} />
              {#if kind === 'rect' || kind === 'ellipse'}<Toggle label="Filled" bind:checked={fill, setFill} />{/if}
            {/if}
          {/if}
          {#if doc.objects.length}
            <div class="grid gap-1">
              <div class="flex items-center justify-between gap-2">
                <p class="text-[13px] font-medium text-fg-2">Marks (top first)</p>
                <button type="button" class="btn btn-ghost btn-sm" onclick={() => { selId = null; commitDoc({ ...h.present, objects: [] }); }}><span class="text-[16px] flex" aria-hidden="true">{@html iTrash}</span>Clear all</button>
              </div>
              <ul class="grid gap-1 text-sm">
                {#each [...doc.objects].reverse() as o (o.id)}
                  <li class="flex items-center gap-1 rounded-md {selId === o.id ? 'bg-tint' : ''}">
                    <button type="button" class="flex-1 min-w-0 text-left truncate px-2 py-2 rounded-md" aria-pressed={selId === o.id}
                      aria-label="{label(o)}. Arrow keys move it, Alt + arrows resize, Delete removes."
                      onclick={() => (selId = selId === o.id ? null : o.id)} onfocus={() => (selId = o.id)} onkeydown={objKey}>{label(o)}</button>
                    <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Remove {label(o)}" onclick={() => removeObj(o.id)}><span class="text-[16px] flex" aria-hidden="true">{@html iX}</span></button>
                  </li>
                {/each}
              </ul>
            </div>
          {/if}
        {/if}
      </div>
    </div>

    <div class="card p-5 grid gap-4">
      <Segmented label="Format" bind:value={s.format} options={[{ value: 'auto', label: 'Same as original' }, { value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }, { value: 'webp', label: 'WebP' }]} />
      {#if src && exportFormat(s.format, src.format) !== 'png'}
        <Range label="Quality" min={1} max={100} suffix=" %" bind:value={s.quality} />
      {/if}
      {#if out && file}
        {@const o = out}
        <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
          <p class="text-[13px] font-medium text-fg-2 break-all">{o.name}</p>
          <p class="text-2xl font-bold text-primary tabular">{o.w} × {o.h}<span class="ml-2 text-base font-semibold text-fg-2">· {fmtBytes(o.blob.size)}</span></p>
          <p class="text-[13px] text-fg-2">{edits.length ? edits.join(' · ') : 'No edits yet'}{rendering ? ' · updating…' : ''}</p>
          <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" disabled={rendering} onclick={() => downloadBlob(o.blob, o.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download</button></div>
        </div>
      {:else if src}
        <div class="text-fg-2" role="status">Making the full-size image…</div>
      {/if}
    </div>
  </div>
</div>
