<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Field from '../../components/Field.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Range from '../image-convert/Range.svelte';
  import { fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload, iPlus, iTrash, iX } from '../../lib/icons';
  import { openImage, resolveOutput, type Source } from '../image-convert/image';
  import { ACCEPT, outName } from '../image-convert/formats';
  import Pixels from '../image-effects/Pixels.svelte';
  import { readPixels, previewSize, encodeImg, pixelWorker, errText } from '../image-effects/canvas';
  import { hexRgb } from '../image-effects/logic';
  import type { Img, Rect } from '../image-effects/ops';
  import { redact, scaleBoxes, newBox, fromPoints, type Mode, type Opts } from './logic';

  type S = { mode: string; blocks: number; color: string; whole: boolean };
  let { s, suffix = '-redacted', initial = [] }: { s: S; suffix?: string; initial?: File[] } = $props();

  const runFull = pixelWorker<Img>();
  let file = $state<File | null>(null);
  let src = $state.raw<Source | null>(null);
  let base = $state.raw<Img | null>(null);
  let k = $state(1);
  let boxes = $state<Rect[]>([]);
  let sel = $state(-1);
  let out = $state.raw<{ blob: Blob; name: string; w: number; h: number } | null>(null);
  let error = $state('');
  let rendering = $state(false);
  let stage = $state<HTMLDivElement>();

  const W = $derived(src?.width ?? 1), H = $derived(src?.height ?? 1);
  const opts = $derived<Opts>({ mode: s.mode as Mode, blocks: Number(s.blocks), color: hexRgb(s.color) });
  const areas = $derived(s.whole ? [{ x: 0, y: 0, w: W, h: H }] : boxes);
  const preview = $derived(base ? redact(base, scaleBoxes(areas, k), opts, k) : null);

  async function open(files: File[]) {
    const f = files[0];
    file = f; src = null; base = null; out = null; error = ''; boxes = []; sel = -1;
    try {
      const next = await openImage(f);
      if (file !== f) { next.close(); return; }
      const p = previewSize(next.width, next.height);
      base = readPixels(next, p.w, p.h);
      k = p.k;
      src = next;
    } catch (e) { if (file === f) error = errText(e, 'This image could not be opened.'); }
  }
  $effect(() => { const cur = src; return () => cur?.close(); });
  // svelte-ignore state_referenced_locally
  if (initial.length) open(initial);

  // Full-size result (re-encoded, so metadata is dropped) shortly after the boxes stop changing.
  $effect(() => {
    const sr = src, f = file, list = areas.map((b) => ({ ...b })), o = { ...opts, color: [...opts.color] as Opts['color'] };
    if (!sr || !f || !list.length) { rendering = false; return; }
    rendering = true;
    let live = true;
    const t = setTimeout(async () => {
      try {
        const { fmt } = await resolveOutput(sr, { format: 'same', quality: 0.92 });
        const r = await runFull({ kind: 'redact', img: readPixels(sr, sr.width, sr.height), boxes: list, opts: o, k: 1 });
        const blob = await encodeImg(r, fmt);
        if (live) out = { blob, name: outName(f.name, fmt, suffix), w: r.width, h: r.height };
      } catch (e) {
        if (live && !(e instanceof Error && e.message === 'superseded')) error = errText(e, 'Saving the image failed.');
      }
      if (live) rendering = false;
    }, 300);
    return () => { live = false; clearTimeout(t); };
  });

  function add() { boxes.push(newBox(W, H, boxes.length)); sel = boxes.length - 1; }
  function remove(i: number) { boxes.splice(i, 1); sel = -1; }

  // Pointer: drag on the image draws a box, drag a box moves it, its corner resizes it.
  type Drag = { kind: 'draw' | 'move' | 'size'; x: number; y: number; i: number; start: Rect };
  let drag: Drag | null = null;
  const toImage = (e: PointerEvent) => {
    const r = stage!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  function down(e: PointerEvent, kind: Drag['kind'], i = -1) {
    if (s.whole) return;
    e.preventDefault(); e.stopPropagation();
    stage!.setPointerCapture(e.pointerId);
    const p = toImage(e);
    if (kind === 'draw') { boxes.push({ x: p.x, y: p.y, w: 1, h: 1 }); i = boxes.length - 1; }
    sel = i;
    drag = { kind, ...p, i, start: { ...boxes[i] } };
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    const p = toImage(e), d = drag, b = d.start;
    if (d.kind === 'draw') boxes[d.i] = fromPoints(d.x, d.y, p.x, p.y, W, H) ?? { ...b, w: 1, h: 1 };
    else if (d.kind === 'move') boxes[d.i] = { ...b, x: clamp(b.x + p.x - d.x, 0, W - b.w), y: clamp(b.y + p.y - d.y, 0, H - b.h) };
    else boxes[d.i] = { ...b, w: clamp(b.w + p.x - d.x, 4, W - b.x), h: clamp(b.h + p.y - d.y, 4, H - b.y) };
  }
  function up() {
    // A click without a drag leaves a 1 px box: drop it.
    if (drag?.kind === 'draw' && boxes[drag.i] && boxes[drag.i].w < 4 && boxes[drag.i].h < 4) remove(drag.i);
    drag = null;
  }
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(lo, hi), Math.max(lo, v));
  function key(e: KeyboardEvent, i: number) {
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(i); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const step = Math.max(1, Math.round(Math.max(W, H) / 100)), b = boxes[i];
    boxes[i] = e.shiftKey
      ? { ...b, w: clamp(b.w + d[0] * step, 4, W - b.x), h: clamp(b.h + d[1] * step, 4, H - b.y) }
      : { ...b, x: clamp(b.x + d[0] * step, 0, W - b.w), y: clamp(b.y + d[1] * step, 0, H - b.h) };
  }
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  const ready = $derived(s.whole || boxes.length > 0);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
  <div class="grid gap-4 min-w-0">
    <FileDrop label="Image" accept={ACCEPT} onfiles={open} compact={!!file} hint="PNG, JPEG, WebP, GIF, BMP, AVIF or SVG, up to 50 megapixels." />
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else if base}
      <div class="card p-3 grid gap-3 min-w-0 place-items-center bg-subtle">
        <div bind:this={stage} class="relative select-none touch-none {s.whole ? '' : 'cursor-crosshair'}" style="width:min(100%, calc(70vh * {W / H}))"
          role="presentation" onpointerdown={(e) => down(e, 'draw')} onpointermove={move} onpointerup={up} onpointercancel={up}>
          <div role="img" aria-label="Preview of the redacted image">
            <Pixels img={preview} class="block w-full h-auto" />
          </div>
          {#if !s.whole}
            {#each boxes as b, i (i)}
              <div role="button" tabindex="0" aria-label="Area {i + 1}: {Math.round(b.w)} × {Math.round(b.h)} at {Math.round(b.x)}, {Math.round(b.y)}. Arrow keys move, Shift + arrows resize, Delete removes."
                aria-pressed={sel === i}
                class="absolute cursor-move outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary border-2 {sel === i ? 'border-primary' : 'border-white/90'}"
                style="left:{pct(b.x, W)};top:{pct(b.y, H)};width:{pct(b.w, W)};height:{pct(b.h, H)};box-shadow:0 0 0 1px rgb(0 0 0 / 0.6)"
                onpointerdown={(e) => down(e, 'move', i)} onkeydown={(e) => key(e, i)} onfocus={() => (sel = i)}>
                <span role="presentation" class="absolute -right-2 -bottom-2 size-4 rounded-full border-2 border-white bg-primary cursor-nwse-resize"
                  onpointerdown={(e) => down(e, 'size', i)}></span>
              </div>
            {/each}
          {/if}
        </div>
        <p class="text-xs text-fg-3 justify-self-start">
          {s.whole ? 'The whole image is covered.' : 'Drag on the image to draw a box; drag a box to move it, its corner dot to resize.'}
        </p>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Opening…</div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="card p-5 grid gap-4">
      <Segmented label="Cover with" bind:value={s.mode} options={[{ value: 'solid', label: 'Solid' }, { value: 'pixelate', label: 'Pixelate' }, { value: 'blur', label: 'Blur' }]} />
      {#if s.mode === 'solid'}
        <Field label="Fill colour">
          {#snippet children({ id, describedby })}
            <input {id} type="color" bind:value={s.color} aria-describedby={describedby} class="h-11 w-20 rounded-sm border border-line-strong bg-surface p-1 cursor-pointer" />
          {/snippet}
        </Field>
      {:else}
        <Range label="Blocks across" bind:value={s.blocks} min={1} max={12} hint="Cells across each box's shorter side (never smaller than 8 px). Fewer hides more. For text, Solid is safest." />
      {/if}
      <Toggle label="Whole image" bind:checked={s.whole} hint="Cover everything instead of drawing boxes." />
      {#if !s.whole}
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn btn-secondary btn-sm" disabled={!src} onclick={add}><span class="text-[16px] flex" aria-hidden="true">{@html iPlus}</span>Add box</button>
          {#if boxes.length}
            <button type="button" class="btn btn-ghost btn-sm" onclick={() => { boxes = []; sel = -1; }}><span class="text-[16px] flex" aria-hidden="true">{@html iTrash}</span>Clear all</button>
          {/if}
        </div>
        {#if boxes.length}
          <ul class="grid gap-1 text-sm">
            {#each boxes as b, i (i)}
              <li class="flex items-center justify-between gap-2 rounded-md px-2 {sel === i ? 'bg-tint' : ''}">
                <span class="tabular text-fg-2">Area {i + 1}: {Math.round(b.w)} × {Math.round(b.h)} px</span>
                <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Remove area {i + 1}" onclick={() => remove(i)}><span class="text-[16px] flex" aria-hidden="true">{@html iX}</span></button>
              </li>
            {/each}
          </ul>
        {/if}
      {/if}
    </div>

    {#if out && file && ready}
      {@const o = out}
      <div class="rounded-lg border border-primary/20 bg-tint p-4 grid gap-1" aria-live="polite">
        <p class="text-[13px] font-medium text-fg-2 break-all">{o.name}</p>
        <p class="text-2xl font-bold text-primary tabular">{s.whole ? 'Whole image' : `${boxes.length} ${boxes.length === 1 ? 'area' : 'areas'}`}<span class="ml-2 text-base font-semibold text-fg-2">· {fmtBytes(o.blob.size)}</span></p>
        <p class="text-[13px] text-fg-2">{o.w} × {o.h} · metadata removed{rendering ? ' · updating…' : ''}</p>
        <div class="mt-2"><button type="button" class="btn btn-primary btn-sm" disabled={rendering} onclick={() => downloadBlob(o.blob, o.name)}><span class="text-[16px] flex" aria-hidden="true">{@html iDownload}</span>Download</button></div>
      </div>
    {:else if src}
      <div class="card p-5 text-fg-2" role="status">{ready ? 'Making the redacted image…' : 'Draw a box over what you want to hide, or press Add box.'}</div>
    {/if}
  </div>
</div>
