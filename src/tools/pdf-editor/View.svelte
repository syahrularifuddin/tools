<script lang="ts">
  // The PDF editing workspace. `mode` picks the tools: editor (text, images, shapes, whiteout, forms,
  // page ops), annotate (highlight, underline, strike, freehand, notes), sign, or studio (all of
  // them plus a watermark). Everything is flattened into the pages by ./flatten.ts on Apply.
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import Page from '../pdf-organizer/Page.svelte';
  import Output from '../pdf-organizer/Output.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import BlobImg from '../../components/BlobImg.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Field from '../../components/Field.svelte';
  import Shape from './Shape.svelte';
  import Signature from './Signature.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { canvasToBlob, loadBitmap, makeCanvas } from '../../lib/files';
  import { iTrash } from '../../lib/icons';
  import { destroy, errorMessage, pageSize, renderPage, type Opened } from '../pdf-viewer/pdfjs';
  import { pdfBlob } from '../pdf-compress/pdflib';
  import { move as moveItem, stem, type OutPdf } from '../pdf-organizer/logic';
  import { POSITIONS, type Pos, type Stamp } from '../pdf-watermark/logic';
  import { buildPdf, readFields, type BuildResult, type StoredImage } from './flatten';
  import {
    FONT_CSS, FONT_NAMES, MODES, PLACED, TOOL_NAMES, asFont, asMode, commit, deletePage, describe, dispSize, duplicatePage,
    endGesture, fieldDefaults, fit, fromDrag, hasColor, hasStroke, hasText, history, hitTest, insertBlank, isIdentity, linesOf,
    moveBy, movePage, onHandle, penFromPoints, placeAt, redo, resizeBy, resizeTo, rotatePage, screenDelta, screenToView, startDoc,
    summary, undo, handleOf, span, isLine,
    type Doc, type FieldInfo, type FieldValue, type History, type Kind, type Measure, type Obj, type Tool,
  } from './logic';

  let { slug, mode: modeProp = 'editor', initial = [] }: { slug: string; mode?: string; initial?: File[] } = $props();
  const mode = asMode(modeProp);
  const M = MODES[mode];

  const s = toolState(slug, {
    tool: M.first as string, color: '#1d5cf0', textColor: '#111111', hl: '#ffd43b', mark: '#d92d20', note: '#d4a200',
    stroke: '2', size: '14', font: 'helvetica',
    sigMode: 'type', ink: '#1a1a1a', sigStyle: 'script', sigClean: true,
    flatten: false, wm: false, wmText: 'CONFIDENTIAL', wmPos: 'mc', wmSize: '60', wmOpacity: '20', wmAngle: '45',
  });
  type Key = 'color' | 'textColor' | 'hl' | 'mark' | 'note';
  const colorKey = (k: Kind): Key => (k === 'text' ? 'textColor' : k === 'highlight' ? 'hl' : k === 'underline' || k === 'strike' ? 'mark' : k === 'note' ? 'note' : 'color');
  const tools: Tool[] = ['select', ...M.tools];
  const tool = $derived((tools.includes(s.tool as Tool) ? s.tool : M.first) as Tool);
  const SIZES = ['8', '9', '10', '11', '12', '14', '16', '18', '20', '24', '28', '32', '36', '48', '60', '72'];
  const WIDTHS = ['1', '2', '3', '4', '6', '8', '12'];

  let src = $state.raw<Opened | null>(null);
  let h = $state.raw<History<Doc>>(history({ pages: [], objs: [] }));
  const ed = $derived(h.present);
  let curId = $state(0);
  let selId = $state(-1);
  let images = $state.raw<Record<number, StoredImage>>({});
  let pendingImg = $state(-1);
  let imgError = $state('');
  let fields = $state.raw<FieldInfo[]>([]);
  let values = $state<Record<string, FieldValue>>({});
  let out = $state.raw<{ files: OutPdf[]; doc: Doc; vals: string; opts: string; r: BuildResult } | null>(null);
  let busy = $state(false);
  let error = $state('');
  let renderError = $state('');
  let notice = $state('');
  let nextId = 1;
  const newId = () => nextId++;

  const cur = $derived(ed.pages.find((p) => p.id === curId) ?? ed.pages[0]);
  const curIndex = $derived(cur ? ed.pages.indexOf(cur) : -1);
  const pageObjs = $derived(cur ? ed.objs.filter((o) => o.page === cur.id) : []);
  const sel = $derived(ed.objs.find((o) => o.id === selId && o.page === cur?.id) ?? null);
  const disp = $derived(cur ? dispSize(cur.size, cur.rotate) : { width: 1, height: 1 });
  let stage = $state<HTMLDivElement>();
  let stageW = $state(0);
  const k = $derived(stageW > 0 ? stageW / disp.width : 1); // CSS px per point
  const same = $derived(src ? isIdentity(ed.pages, src.doc.numPages) : true);
  const optsKey = $derived(JSON.stringify([s.flatten, s.wm, s.wmText, s.wmPos, s.wmSize, s.wmOpacity, s.wmAngle]));
  const stale = $derived(!!out && (out.doc !== ed || out.vals !== JSON.stringify(values) || out.opts !== optsKey));
  const usesWhiteout = $derived(tool === 'whiteout' || ed.objs.some((o) => o.kind === 'whiteout'));

  const { ctx: mctx } = makeCanvas(1, 1);
  const measure: Measure = (t, size, font) => { mctx.font = `${size}px ${FONT_CSS[font]}`; return mctx.measureText(t).width; };

  async function onopen(o: Opened) {
    await destroy(src?.doc);
    const sizes = [];
    for (let n = 1; n <= o.doc.numPages; n++) sizes.push(await pageSize(o.doc, n));
    nextId = 1;
    src = o; h = history(startDoc(sizes, newId)); curId = h.present.pages[0].id; selId = -1;
    out = null; error = ''; notice = ''; images = {}; pendingImg = -1; fields = []; values = {};
    if (!M.forms) return;
    try {
      const f = await readFields(o.bytes, o.password);
      if (src === o) { fields = f; values = fieldDefaults(f); }
    } catch { /* forms are optional; a file pdf-lib can't read fails again, with a message, on Apply */ }
  }

  // Draw the current page. Renders are chained: pdf.js refuses two renders into one canvas at once.
  let canvas = $state<HTMLCanvasElement>();
  let chain: Promise<unknown> = Promise.resolve();
  const renderKey = $derived(cur ? `${cur.src}:${cur.size.width}x${cur.size.height}` : '');
  $effect(() => {
    const d = src?.doc, c = canvas, rk = renderKey, p = cur;
    if (!d || !c || !p) return;
    chain = chain.then(async () => {
      if (rk !== renderKey || d !== src?.doc) return;
      const scale = Math.min(3, 1.5 * (window.devicePixelRatio || 1));
      try {
        if (p.src === null) {
          c.width = Math.round(p.size.width * scale); c.height = Math.round(p.size.height * scale);
          const x = c.getContext('2d')!;
          x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
        } else await renderPage(d, p.src, scale, { canvas: c });
        renderError = '';
      } catch (e) { renderError = errorMessage(e); }
    });
  });

  /* ---------- edits ---------- */

  function commitDoc(d: Doc, key = '') { h = commit(h, d, key); }
  function setObj(o: Obj, key = '') { const f = fit(o, measure); commitDoc({ ...ed, objs: ed.objs.map((x) => (x.id === f.id ? f : x)) }, key); }
  function addObj(o: Obj) { const f = fit(o, measure); commitDoc({ ...ed, objs: [...ed.objs, f] }); selId = f.id; }
  function removeObj(id: number) { commitDoc({ ...ed, objs: ed.objs.filter((o) => o.id !== id) }); if (selId === id) selId = -1; stage?.focus(); }
  const find = (id: number) => ed.objs.find((o) => o.id === id);

  function make(kind: Kind, box: Pick<Obj, 'x' | 'y' | 'w' | 'h' | 'pts'>, img?: number, id = newId()): Obj {
    return {
      id, page: cur!.id, kind, ...box, color: s[colorKey(kind)], width: Number(s.stroke) || 2,
      text: kind === 'text' ? 'Your text' : kind === 'note' ? 'Note' : undefined,
      size: kind === 'note' ? 11 : Number(s.size) || 14, font: asFont(s.font), img,
    };
  }
  function store(im: StoredImage): number { const id = newId(); images = { ...images, [id]: im }; return id; }

  let sig = $state<ReturnType<typeof Signature>>();

  async function addAt(cx: number, cy: number) {
    const t = tool;
    if (t === 'select' || !cur) return;
    let img: number | undefined, aspect = 1;
    notice = '';
    if (t === 'image') {
      if (pendingImg < 0) { notice = 'Choose an image to place first.'; return; }
      img = pendingImg; aspect = images[img].h / images[img].w;
    } else if (t === 'signature') {
      const im = await sig?.build();
      if (!im) return;
      img = store(im); aspect = im.h / im.w;
    }
    addObj(make(t, placeAt(t, cx, cy, aspect), img));
    if (PLACED.has(t)) s.tool = 'select';
  }
  const addCentre = () => cur && addAt(cur.size.width / 2, cur.size.height / 2);
  function placeSig(im: StoredImage) {
    if (!cur) return;
    const img = store(im);
    addObj(make('signature', placeAt('signature', cur.size.width / 2, cur.size.height / 2, im.h / im.w), img));
    s.tool = 'select';
  }

  async function takeImage(files: File[]) {
    const f = files[0];
    if (!f) return;
    imgError = '';
    try {
      const bmp = await loadBitmap(f);
      const r = Math.min(1, 3000 / Math.max(bmp.width, bmp.height));
      const { canvas: c, ctx } = makeCanvas(bmp.width * r, bmp.height * r);
      ctx.drawImage(bmp, 0, 0, c.width, c.height);
      bmp.close();
      const jpeg = /jpe?g/i.test(f.type);
      pendingImg = store({ blob: await canvasToBlob(c, jpeg ? 'image/jpeg' : 'image/png', 0.92), w: c.width, h: c.height, jpeg });
    } catch { imgError = `${f.name} could not be read as an image.`; }
  }

  /* ---------- options: the selected object, else the defaults for the current tool ---------- */

  const target = $derived<Kind | null>(sel ? sel.kind : tool === 'select' ? null : tool);
  const ck = $derived(target ? colorKey(target) : 'color');
  function setProp<K extends keyof Obj>(prop: K, v: Obj[K]) {
    if (sel) setObj({ ...sel, [prop]: v }, `p${sel.id}${prop}`);
  }
  const color = { get: () => sel?.color ?? s[ck], set: (v: string) => { s[ck] = v; setProp('color', v); } };
  const width = { get: () => String(sel?.width ?? s.stroke), set: (v: string) => { s.stroke = v; setProp('width', Number(v)); } };
  const fsize = { get: () => String(sel?.size ?? s.size), set: (v: string) => { s.size = v; setProp('size', Number(v)); } };
  const font = { get: () => sel?.font ?? s.font, set: (v: string) => { s.font = v; setProp('font', asFont(v)); } };
  const sizeOpts = $derived([...new Set([...SIZES, fsize.get()])].sort((a, b) => Number(a) - Number(b)));

  /* ---------- pointer ---------- */

  type Gesture = { t: 'move'; id: number; lx: number; ly: number; key: string } | { t: 'resize'; id: number; key: string } | { t: 'draw'; kind: Kind; ax: number; ay: number; pts: number[] };
  let g: Gesture | null = null;
  let draft = $state.raw<Obj | null>(null);
  let gseq = 0;

  function pt(e: PointerEvent) {
    const r = stage!.getBoundingClientRect();
    return screenToView(e.clientX - r.left, e.clientY - r.top, r.width, r.height, cur!.size, cur!.rotate);
  }
  async function down(e: PointerEvent) {
    if (e.button !== 0 || !cur || !stage) return;
    stage.focus();
    const p = pt(e), tol = 6 / k;
    if (sel && onHandle(sel, p.x, p.y, tol * 1.5)) { stage.setPointerCapture(e.pointerId); g = { t: 'resize', id: sel.id, key: `g${++gseq}` }; return; }
    const id = hitTest(ed.objs, cur.id, p.x, p.y, tol);
    if (tool === 'select' || (id >= 0 && id === selId)) {
      selId = id;
      if (id >= 0) { stage.setPointerCapture(e.pointerId); g = { t: 'move', id, lx: p.x, ly: p.y, key: `g${++gseq}` }; }
      return;
    }
    if (PLACED.has(tool)) { await addAt(p.x, p.y); return; }
    stage.setPointerCapture(e.pointerId);
    selId = -1;
    g = { t: 'draw', kind: tool, ax: p.x, ay: p.y, pts: [p.x, p.y] };
  }
  function pmove(e: PointerEvent) {
    if (!g || !cur) return;
    const p = pt(e);
    if (g.t === 'move') {
      const o = find(g.id);
      if (o) setObj(moveBy(o, p.x - g.lx, p.y - g.ly), g.key);
      g.lx = p.x; g.ly = p.y;
    } else if (g.t === 'resize') {
      const o = find(g.id);
      if (o) setObj(resizeTo(o, p.x, p.y), g.key);
    } else if (g.kind === 'pen') {
      g.pts.push(p.x, p.y);
      draft = make('pen', penFromPoints(g.pts), undefined, -1);
    } else {
      const b = fromDrag(g.kind, g.ax, g.ay, p.x, p.y);
      draft = b ? make(g.kind, b, undefined, -1) : null;
    }
  }
  function pup() {
    if (g?.t === 'draw' && cur) {
      const kind = g.kind;
      addObj(draft ? { ...draft, id: newId() } : make(kind, kind === 'pen' ? penFromPoints(g.pts) : placeAt(kind, g.ax, g.ay)));
    }
    h = endGesture(h);
    g = null; draft = null;
  }

  /* ---------- keyboard ---------- */

  function objKey(e: KeyboardEvent) {
    const o = sel;
    if (e.key === 'Enter' && !o && e.currentTarget === stage) { e.preventDefault(); addCentre(); return; }
    if (!o || !cur) return;
    const step = e.shiftKey ? 10 : 1;
    const dir: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const d = dir[e.key];
    if (d) {
      e.preventDefault();
      const v = screenDelta(d[0], d[1], cur.rotate);
      setObj(e.altKey ? resizeBy(o, v.x, v.y) : moveBy(o, v.x, v.y), `k${o.id}${e.altKey ? 'r' : 'm'}`);
    } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeObj(o.id); }
    else if (e.key === 'Escape') selId = -1;
  }
  function onKeyup() { h = endGesture(h); }

  function fixSel() { if (!ed.objs.some((o) => o.id === selId)) selId = -1; }
  function doUndo() { h = undo(h); fixSel(); }
  function doRedo() { h = redo(h); fixSel(); }
  function winKey(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || !src || (e.target as HTMLElement)?.closest?.('input, textarea, select')) return;
    const key = e.key.toLowerCase();
    if (key === 'z' && !e.shiftKey) { e.preventDefault(); doUndo(); }
    else if ((key === 'z' && e.shiftKey) || key === 'y') { e.preventDefault(); doRedo(); }
  }

  /* ---------- pages ---------- */

  function go(id: number) { curId = id; selId = -1; }
  function pageOp(d: Doc, nextCur?: number) { commitDoc(d); if (nextCur !== undefined) curId = nextCur; selId = -1; }
  function deleteCur() {
    if (!cur || ed.pages.length < 2) return;
    const i = curIndex, d = deletePage(ed, cur.id);
    pageOp(d, d.pages[Math.min(i, d.pages.length - 1)].id);
  }
  function blankAfter() {
    if (!cur) return;
    const d = insertBlank(ed, cur.id, newId);
    pageOp(d, d.pages[curIndex + 1].id);
  }
  let dragId = 0;
  function dropOn(id: number) {
    const from = ed.pages.findIndex((p) => p.id === dragId), to = ed.pages.findIndex((p) => p.id === id);
    if (M.pageOps && from >= 0 && to >= 0 && from !== to) pageOp({ ...ed, pages: moveItem(ed.pages, from, to) });
    dragId = 0;
  }
  function stripKey(e: KeyboardEvent, i: number) {
    const p = ed.pages[i];
    const k = e.key;
    if (M.pageOps && e.altKey && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); curId = p.id; pageOp(movePage(ed, p.id, k === 'ArrowLeft' ? -1 : 1)); }
    else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault();
      const n = ed.pages[i + (k === 'ArrowLeft' ? -1 : 1)];
      if (n) { go(n.id); (e.currentTarget as HTMLElement).parentElement?.[k === 'ArrowLeft' ? 'previousElementSibling' : 'nextElementSibling']?.querySelector('button')?.focus(); }
    } else if (M.pageOps && (k === 'Delete' || k === 'Backspace')) { e.preventDefault(); curId = p.id; deleteCur(); }
    else if (M.pageOps && (k === 'r' || k === 'R')) { e.preventDefault(); pageOp(rotatePage(ed, p.id, k === 'R' ? -90 : 90)); }
  }

  /* ---------- output ---------- */

  async function apply() {
    if (!src) return;
    const o = src, d = ed, vals = { ...values }, opts = optsKey;
    const stamp: Stamp | null = M.watermark && s.wm && s.wmText.trim()
      ? { text: s.wmText, pos: s.wmPos as Pos, size: Number(s.wmSize) || 60, angle: Number(s.wmAngle) || 0, opacity: (Number(s.wmOpacity) || 20) / 100, color: '#808080', font: 'helvetica-bold' }
      : null;
    busy = true; error = ''; out = null;
    try {
      const r = await buildPdf({ bytes: o.bytes, password: o.password, total: o.doc.numPages, doc: d, images, fields, values: vals, flattenForm: M.forms && s.flatten, stamp });
      if (src === o) out = { files: [{ name: `${stem(o.file.name)}-${M.suffix}.pdf`, blob: pdfBlob(r.bytes), pages: r.pages }], doc: d, vals: JSON.stringify(vals), opts, r };
    } catch (e) {
      error = errorMessage(e);
    } finally {
      busy = false;
    }
  }
  const outNote = $derived(out ? [
    `${summary(out.doc, M.noun)} flattened into the pages.`,
    out.r.filled ? `${out.r.filled} form field${out.r.filled === 1 ? '' : 's'} filled.` : '',
    out.r.failed.length ? `Could not fill: ${out.r.failed.join(', ')}.` : '',
    out.r.replaced ? `${out.r.replaced} character${out.r.replaced === 1 ? '' : 's'} the standard PDF fonts can't show became "?".` : '',
    src?.password ? 'The new file has no password.' : '',
  ].filter(Boolean).join(' ') : '');

  const keysHelp = 'Enter adds one in the middle; arrows move the selected item (Shift: 10 pt), Alt + arrows resize it, Delete removes it, Ctrl+Z undoes.';
</script>

<svelte:window onkeydown={winKey} />

<!-- On phones the page comes right after the tools; forms and watermark follow it. -->
<div class="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:grid-rows-[auto_1fr] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <PdfOpen {initial} {onopen} />
    </div>

    {#if src}
      <div class="card p-5 grid gap-3">
        <p class="text-sm text-fg-2" aria-live="polite">{summary(ed, M.noun)}{same ? '' : ` · ${ed.pages.length} page${ed.pages.length === 1 ? '' : 's'} after page changes`}</p>
        <button type="button" class="btn btn-primary justify-self-start" disabled={busy} onclick={apply}>Apply changes</button>
        {#if busy}<p class="text-sm text-fg-2" role="status">Building the new PDF…</p>{/if}
        {#if error}<p class="hint-error" role="alert">{error}</p>{/if}
      </div>
      {#if out && !busy}
        <Output files={out.files} from={{ pages: src.doc.numPages, size: src.file.size }} note={outNote}
          stale={stale ? 'Press Apply changes again to include the latest edits.' : ''} />
      {/if}

      <div class="card p-5 grid gap-4">
        <div class="grid gap-2">
          <p class="label" id="pe-tools">Tool</p>
          <div role="toolbar" aria-labelledby="pe-tools" class="flex flex-wrap gap-1.5">
            {#each tools as t (t)}
              <button type="button" class="btn btn-sm {tool === t ? 'btn-primary' : 'btn-secondary'}" aria-pressed={tool === t}
                onclick={() => { s.tool = t; notice = ''; }}>{TOOL_NAMES[t]}</button>
            {/each}
          </div>
        </div>

        {#if M.tools.includes('signature')}
          <div class={tool === 'signature' ? '' : 'hidden'}><Signature bind:this={sig} {s} onplace={placeSig} /></div>
        {/if}
        {#if tool === 'image'}
          <div class="grid gap-2">
            <FileDrop label="Image to place" accept="image/*" compact onfiles={takeImage} hint="PNG, JPEG, WebP or GIF." />
            {#if imgError}<p class="hint-error" role="alert">{imgError}</p>{/if}
            {#if pendingImg >= 0 && images[pendingImg]}
              <BlobImg blob={images[pendingImg].blob} alt="Image ready to place" class="max-h-24 w-auto justify-self-start rounded-sm border border-line" />
            {/if}
          </div>
        {/if}

        {#if target}
          <div class="grid gap-3">
            {#if sel}<p class="text-sm font-medium">Selected: {describe(sel)}</p>{/if}
            {#if sel && hasText(sel.kind)}
              <TextField label="Text content" rows={3} bind:value={() => sel?.text ?? '', (v) => setProp('text', v)} />
            {/if}
            <div class="grid grid-cols-2 gap-3">
              {#if hasColor(target)}
                <Field label="Colour">
                  {#snippet children({ id, describedby })}
                    <input {id} type="color" aria-describedby={describedby} bind:value={color.get, color.set}
                      class="h-11 w-20 rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" />
                  {/snippet}
                </Field>
              {/if}
              {#if hasStroke(target)}<Select label="Line width" bind:value={width.get, width.set} options={WIDTHS.map((w) => ({ value: w, label: `${w} pt` }))} />{/if}
              {#if hasText(target)}
                <Select label="Font" bind:value={font.get, font.set} options={Object.entries(FONT_NAMES).map(([value, label]) => ({ value, label }))} />
                <Select label="Font size" bind:value={fsize.get, fsize.set} options={sizeOpts.map((v) => ({ value: v, label: `${v} pt` }))} />
              {/if}
            </div>
          </div>
        {/if}

        {#if usesWhiteout}
          <p class="rounded-lg border border-line bg-subtle p-3 text-sm text-fg-2" role="note">
            <span class="font-semibold text-fg">Whiteout only covers.</span> It paints a white box over the page, but the text underneath stays in the file and can still be selected, copied or extracted. To remove it for good, use PDF Redact.
          </p>
        {/if}
        {#if notice}<p class="hint-error" role="alert">{notice}</p>{/if}

        <div class="flex flex-wrap gap-2">
          {#if tool !== 'select' && tool !== 'signature'}
            <button type="button" class="btn btn-secondary btn-sm" onclick={addCentre}>Add to page</button>
          {/if}
          {#if sel}
            <button type="button" class="btn btn-ghost btn-sm" onclick={() => sel && removeObj(sel.id)}>
              <span class="text-[16px] flex" aria-hidden="true">{@html iTrash}</span>Delete item
            </button>
          {/if}
        </div>
        <p class="hint">{tool === 'select' ? 'Click an item on the page to select it, then drag it, or drag its corner dot to resize.' : PLACED.has(tool) ? `Click the page where the ${TOOL_NAMES[tool].toLowerCase()} should go, or press Add to page.` : `Drag on the page to draw, or press Add to page.`}</p>
      </div>

    {/if}
  </div>

  <div class="grid gap-3 min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2">
    {#if src && cur}
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <button type="button" class="btn btn-secondary btn-sm" disabled={curIndex <= 0} onclick={() => go(ed.pages[curIndex - 1].id)}>Previous page</button>
          <button type="button" class="btn btn-secondary btn-sm" disabled={curIndex >= ed.pages.length - 1} onclick={() => go(ed.pages[curIndex + 1].id)}>Next page</button>
        </div>
        <p class="text-sm text-fg-2 tabular" aria-live="polite">Page {curIndex + 1} of {ed.pages.length}{cur.src === null ? ' (blank)' : ''}{cur.rotate ? ` · turned ${cur.rotate}°` : ''}</p>
        <div class="flex items-center gap-2">
          <button type="button" class="btn btn-secondary btn-sm" disabled={!h.past.length} onclick={doUndo} aria-keyshortcuts="Control+Z Meta+Z">Undo</button>
          <button type="button" class="btn btn-secondary btn-sm" disabled={!h.future.length} onclick={doRedo} aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y">Redo</button>
        </div>
      </div>

      {#if M.pageOps}
        <div class="flex flex-wrap gap-1.5" role="toolbar" aria-label="This page">
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => pageOp(rotatePage(ed, cur.id, -90))}>Rotate left</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => pageOp(rotatePage(ed, cur.id, 90))}>Rotate right</button>
          <button type="button" class="btn btn-ghost btn-sm" disabled={curIndex <= 0} onclick={() => pageOp(movePage(ed, cur.id, -1))}>Move earlier</button>
          <button type="button" class="btn btn-ghost btn-sm" disabled={curIndex >= ed.pages.length - 1} onclick={() => pageOp(movePage(ed, cur.id, 1))}>Move later</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick={() => pageOp(duplicatePage(ed, cur.id, newId))}>Duplicate page</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick={blankAfter}>Insert blank page</button>
          <button type="button" class="btn btn-ghost btn-sm" disabled={ed.pages.length < 2} onclick={deleteCur}>Delete page</button>
        </div>
      {/if}

      {#if renderError}<p class="hint-error" role="alert">{renderError}</p>{/if}
      <!-- A drawing surface: role="application" so arrow keys reach it; the item list below is the plain-button route. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
      <div bind:this={stage} bind:clientWidth={stageW} tabindex="0" role="application"
        aria-label="Page {curIndex + 1}. {tool === 'select' ? 'Click an item to select it.' : `Tool: ${TOOL_NAMES[tool]}.`} {sel ? `Selected: ${describe(sel)}.` : ''} {keysHelp}"
        class="relative w-full overflow-hidden rounded-md border border-line bg-white select-none touch-none {tool === 'select' ? 'cursor-default' : 'cursor-crosshair'} focus-visible:outline-2 focus-visible:outline-primary"
        style:aspect-ratio="{disp.width} / {disp.height}"
        onpointerdown={down} onpointermove={pmove} onpointerup={pup} onpointercancel={pup} onkeydown={objKey} onkeyup={onKeyup}>
        <div class="absolute left-1/2 top-1/2" style:width="{(cur.size.width / disp.width) * 100}%" style:height="{(cur.size.height / disp.height) * 100}%"
          style:transform="translate(-50%, -50%) rotate({cur.rotate}deg)">
          <canvas bind:this={canvas} class="block w-full h-full" aria-hidden="true"></canvas>
          {#each pageObjs as o (o.id)}
            <Shape {o} view={cur.size} lines={hasText(o.kind) ? linesOf(o, measure) : []} blob={o.img !== undefined ? images[o.img]?.blob ?? null : null} />
          {/each}
          {#if draft}<Shape o={draft} view={cur.size} />{/if}
          {#if sel}
            {@const b = isLine(sel.kind) ? span(sel.x, sel.y, sel.x + sel.w, sel.y + sel.h) : sel}
            {@const hd = handleOf(sel)}
            <svg class="absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox="0 0 {cur.size.width} {cur.size.height}" preserveAspectRatio="none" aria-hidden="true">
              <rect x={b.x - 2 / k} y={b.y - 2 / k} width={b.w + 4 / k} height={b.h + 4 / k} fill="none" stroke="#1d5cf0" stroke-width="1.5" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" />
              <circle cx={hd.x} cy={hd.y} r={6 / k} fill="#1d5cf0" stroke="#ffffff" stroke-width="2" vector-effect="non-scaling-stroke" />
            </svg>
          {/if}
        </div>
      </div>
      <p class="hint">Keys on the page: {keysHelp}</p>

      <div class="card p-4 grid gap-2">
        <p class="text-sm font-medium">On this page ({pageObjs.length})</p>
        {#if pageObjs.length}
          <ul class="grid gap-1" aria-label="Items on this page">
            {#each pageObjs as o (o.id)}
              <li class="flex items-center gap-1 rounded-md {selId === o.id ? 'bg-tint' : ''}">
                <button type="button" class="flex-1 min-w-0 truncate text-left text-sm px-2 py-2 rounded-md hover:text-primary" aria-pressed={selId === o.id}
                  aria-label="{describe(o)}. Arrow keys move it, Alt + arrows resize, Delete removes."
                  onclick={() => (selId = selId === o.id ? -1 : o.id)} onfocus={() => (selId = o.id)} onkeydown={objKey} onkeyup={onKeyup}>{describe(o)}</button>
                <button type="button" class="btn btn-ghost btn-icon btn-sm shrink-0" aria-label="Remove {describe(o)}" onclick={() => removeObj(o.id)}>
                  <span class="text-[16px] flex" aria-hidden="true">{@html iTrash}</span>
                </button>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="text-sm text-fg-2">Nothing added to this page yet.</p>
        {/if}
      </div>

      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div class="overflow-x-auto rounded-lg border border-line p-2" tabindex="0" role="region" aria-label="Pages">
        <ol class="flex gap-2" aria-label="Pages in order">
          {#each ed.pages as p, i (p.id)}
            <li class="w-24 shrink-0">
              <Page doc={src.doc} page={p.src} rotate={p.rotate} position={i + 1} id={p.id} selected={p.id === cur.id}
                ontoggle={() => go(p.id)} onkey={(e) => stripKey(e, i)} ondragstart={() => (dragId = p.id)} ondrop={() => dropOn(p.id)} />
            </li>
          {/each}
        </ol>
      </div>
      {#if M.pageOps}<p class="hint">Pages: click to edit one; drag to reorder; on a focused page, Alt + ← / → moves it, R rotates, Delete removes.</p>{/if}
    {:else}
      <div class="card p-5 grid gap-2 text-sm text-fg-2">
        <p class="font-medium text-fg">Open a PDF to start.</p>
        <p>Pages show here. Pick a tool, then click or drag on the page. Press Apply changes to build a new PDF with everything drawn into the pages; nothing is uploaded.</p>
      </div>
    {/if}
  </div>
  {#if src && (M.forms || M.watermark)}
    <div class="grid gap-4 min-w-0 lg:col-start-1 lg:row-start-2">
    {#if M.forms}
      <div class="card p-5 grid gap-3">
        <p class="text-sm font-medium">Form fields</p>
        {#if !fields.length}
          <p class="text-sm text-fg-2">This PDF has no fillable form fields.</p>
        {:else}
          {#each fields as f (f.name)}
            {#if f.readOnly || f.kind === 'other'}
              <p class="text-sm text-fg-2"><span class="font-medium text-fg">{f.name}</span>: read-only, left as it is.</p>
            {:else if f.kind === 'text'}
              <TextField label={f.name} rows={f.multiline ? 3 : 0} bind:value={() => String(values[f.name] ?? ''), (v) => (values[f.name] = v)} />
            {:else if f.kind === 'check'}
              <Toggle label={f.name} bind:checked={() => values[f.name] === true, (v) => (values[f.name] = v)} />
            {:else}
              <Select label={f.name} bind:value={() => String(values[f.name] ?? ''), (v) => (values[f.name] = v)}
                options={[{ value: '', label: '(none)' }, ...f.options]} />
            {/if}
          {/each}
          <Toggle label="Flatten form fields" bind:checked={s.flatten} hint="Turns the fields into plain page content, so they can no longer be changed." />
          {#if !same && !s.flatten}<p class="hint">Pages were changed, so the new file shows the values but its fields are no longer fillable.</p>{/if}
        {/if}
      </div>
    {/if}

    {#if M.watermark}
      <div class="card p-5 grid gap-3">
        <Toggle label="Add a watermark" bind:checked={s.wm} hint="Grey text drawn on every page when you apply." />
        {#if s.wm}
          <TextField label="Watermark text" bind:value={s.wmText} />
          <div class="grid grid-cols-2 gap-3">
            <Select label="Watermark position" bind:value={s.wmPos} options={POSITIONS} />
            <Select label="Watermark size" bind:value={s.wmSize} options={['24', '36', '48', '60', '72', '96'].map((v) => ({ value: v, label: `${v} pt` }))} />
            <Select label="Watermark opacity" bind:value={s.wmOpacity} options={['10', '20', '30', '50', '80'].map((v) => ({ value: v, label: `${v}%` }))} />
            <Select label="Watermark angle" bind:value={s.wmAngle} options={['0', '30', '45', '60', '90'].map((v) => ({ value: v, label: `${v}°` }))} />
          </div>
        {/if}
      </div>
    {/if}
    </div>
  {/if}
</div>
