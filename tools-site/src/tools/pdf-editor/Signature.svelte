<script lang="ts">
  // Make a signature image: draw it, type it, or upload a picture of it. The result is trimmed to its
  // ink and kept only in memory (it is never saved: a stored signature would be a credential).
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { canvasToBlob, loadBitmap, makeCanvas } from '../../lib/files';
  import { trimBox, whiteToAlpha } from './logic';
  import type { StoredImage } from './flatten';

  let { s, onplace }: {
    s: { sigMode: string; ink: string; sigStyle: string; sigClean: boolean };
    onplace: (im: StoredImage) => void;
  } = $props();

  const STYLES: Record<string, string> = {
    script: '"Segoe Script", "Brush Script MT", "Snell Roundhand", "Apple Chancery", cursive',
    serif: 'italic 1em Georgia, "Times New Roman", serif',
    marker: '"Bradley Hand", "Segoe Print", "Comic Sans MS", "Chalkboard SE", cursive',
  };
  const fontOf = (px: number) => {
    const st = STYLES[s.sigStyle] ?? STYLES.script;
    return st.startsWith('italic') ? `italic ${px}px ${st.replace(/^italic 1em /, '')}` : `${px}px ${st}`;
  };

  let name = $state('');
  let pad = $state<HTMLCanvasElement>();
  let typed = $state<HTMLCanvasElement>();
  let upCanvas = $state<HTMLCanvasElement>();
  let drawn = $state(false);
  let upload = $state.raw<ImageBitmap | null>(null);
  let message = $state('');
  let last: [number, number] | null = null;

  // Typed preview: redraw when the name, style or ink changes.
  $effect(() => {
    const c = typed, t = name.trim(), font = fontOf(64), ink = s.ink;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.font = font;
    c.width = Math.max(200, Math.ceil(ctx.measureText(t).width) + 40);
    c.height = 110;
    ctx.font = font;
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    ctx.fillText(t, 20, 58);
  });

  // Uploaded picture, with the light background faded out if asked.
  $effect(() => {
    const c = upCanvas, b = upload, clean = s.sigClean;
    if (!c || !b) return;
    const k = Math.min(1, 1200 / Math.max(b.width, b.height));
    c.width = Math.max(1, Math.round(b.width * k));
    c.height = Math.max(1, Math.round(b.height * k));
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(b, 0, 0, c.width, c.height);
    if (clean) {
      const d = ctx.getImageData(0, 0, c.width, c.height);
      whiteToAlpha(d.data);
      ctx.putImageData(d, 0, 0);
    }
  });

  async function take(files: File[]) {
    const f = files[0];
    if (!f) return;
    message = '';
    try { upload?.close(); upload = await loadBitmap(f); } catch { upload = null; message = `${f.name} could not be read as an image.`; }
  }

  function at(e: PointerEvent): [number, number] {
    const r = pad!.getBoundingClientRect();
    return [((e.clientX - r.left) * pad!.width) / r.width, ((e.clientY - r.top) * pad!.height) / r.height];
  }
  function stroke(a: [number, number], b: [number, number]) {
    const ctx = pad!.getContext('2d')!;
    ctx.strokeStyle = s.ink;
    ctx.lineWidth = 4;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0] + 0.01, b[1]);
    ctx.stroke();
    drawn = true;
  }
  function pdown(e: PointerEvent) {
    if (e.button !== 0) return;
    pad!.setPointerCapture(e.pointerId);
    last = at(e);
    stroke(last, last);
  }
  function pmove(e: PointerEvent) {
    if (!last) return;
    const p = at(e);
    stroke(last, p);
    last = p;
  }
  function clearPad() {
    pad?.getContext('2d')!.clearRect(0, 0, pad.width, pad.height);
    drawn = false;
  }

  /** The current signature as a trimmed PNG, or null (with a message) when there is nothing to place. */
  export async function build(): Promise<StoredImage | null> {
    const c = s.sigMode === 'draw' ? (drawn ? pad : null) : s.sigMode === 'upload' ? (upload ? upCanvas : null) : name.trim() ? typed : null;
    message = '';
    if (!c) {
      message = s.sigMode === 'draw' ? 'Draw your signature in the box first.' : s.sigMode === 'upload' ? 'Choose a picture of your signature first.' : 'Type your name first.';
      return null;
    }
    const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height);
    const b = trimBox(d.data, c.width, c.height);
    if (!b) { message = 'The signature is empty. Try again with darker ink, or turn off background removal.'; return null; }
    const { canvas, ctx } = makeCanvas(b.w, b.h);
    ctx.drawImage(c, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
    return { blob: await canvasToBlob(canvas, 'image/png'), w: b.w, h: b.h, jpeg: false };
  }

  async function place() {
    const im = await build();
    if (im) onplace(im);
  }
</script>

<div class="grid gap-3">
  <Segmented label="Signature from" bind:value={s.sigMode} options={[{ value: 'draw', label: 'Draw' }, { value: 'type', label: 'Type' }, { value: 'upload', label: 'Upload' }]} />
  {#if s.sigMode === 'draw'}
    <div class="grid gap-1">
      <!-- A drawing pad; signing by keyboard is the Type option. -->
      <canvas bind:this={pad} width="600" height="200" aria-hidden="true"
        class="w-full h-auto rounded-md border border-line-strong bg-white touch-none cursor-crosshair"
        onpointerdown={pdown} onpointermove={pmove} onpointerup={() => (last = null)} onpointercancel={() => (last = null)}></canvas>
      <div class="flex items-center justify-between gap-2">
        <p class="hint">Sign inside the box with a mouse, pen or finger. Using a keyboard? Choose Type.</p>
        <button type="button" class="btn btn-ghost btn-sm" disabled={!drawn} onclick={clearPad}>Clear pad</button>
      </div>
    </div>
  {:else if s.sigMode === 'type'}
    <TextField label="Your name" bind:value={name} placeholder="e.g. Ada Lovelace" />
    <Select label="Handwriting style" bind:value={s.sigStyle} options={[{ value: 'script', label: 'Script' }, { value: 'serif', label: 'Italic serif' }, { value: 'marker', label: 'Hand print' }]} />
    <canvas bind:this={typed} width="200" height="110" aria-hidden="true"
      class="max-w-full h-auto rounded-md border border-line bg-white {name.trim() ? '' : 'hidden'}"></canvas>
  {:else}
    <FileDrop label="Signature image" accept="image/*" compact onfiles={take} hint="A photo or scan of your signature on light paper." />
    <Toggle label="Remove light background" bind:checked={s.sigClean} />
    <canvas bind:this={upCanvas} width="1" height="1" aria-hidden="true"
      class="max-w-full max-h-40 w-auto h-auto rounded-md border border-line bg-white {upload ? '' : 'hidden'}"></canvas>
  {/if}
  <Segmented label="Ink" bind:value={s.ink} options={[{ value: '#1a1a1a', label: 'Black' }, { value: '#1c3f9e', label: 'Blue' }]} />
  {#if message}<p class="hint-error" role="alert">{message}</p>{/if}
  <button type="button" class="btn btn-primary btn-sm justify-self-start" onclick={place}>Place signature</button>
  <p class="hint">Your signature stays in this tab's memory only. It is never saved or uploaded, and it is gone when you close or reload the page.</p>
</div>
