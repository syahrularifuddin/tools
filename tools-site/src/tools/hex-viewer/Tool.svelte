<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes } from '../file-inspector/bytes';
  import { fmtInt } from '../../lib/num';
  import { decodeValues, parseOffset, rowAt, scrollFor, scrollHeight, MAX_SCROLL_PX } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { goto: '' });

  // Only the visible window of the file is read (Blob.slice), so a 50 MB or 5 GB file scrolls the same.
  const ROW_H = 24, VIEW_ROWS = 20, VIEW_H = ROW_H * VIEW_ROWS, CHUNK = 64 * 1024;
  let file = $state<File | null>(null);
  let scroller = $state<HTMLDivElement>();
  let scrollTop = $state(0);
  let sel = $state(0);

  const sc = $derived({ rows: file ? Math.ceil(file.size / 16) : 0, rowH: ROW_H, viewRows: VIEW_ROWS });
  const scaled = $derived(sc.rows * ROW_H > MAX_SCROLL_PX);
  const first = $derived(rowAt(sc, scrollTop, VIEW_H));
  const shown = $derived(Array.from({ length: Math.max(0, Math.min(VIEW_ROWS + 1, sc.rows - first)) }, (_, i) => first + i));

  function open(f: File[]) {
    file = f[0]; sel = 0; scrollTop = 0; win = null;
    if (scroller) scroller.scrollTop = 0;
  }

  // The bytes around the visible rows, re-read only when scrolling leaves the cached window.
  let win = $state<{ file: File; start: number; bytes: Uint8Array } | null>(null);
  $effect(() => {
    const f = file;
    if (!f) return;
    const from = first * 16, to = Math.min(f.size, (first + VIEW_ROWS + 1) * 16);
    if (win && win.file === f && from >= win.start && to <= win.start + win.bytes.length) return;
    const start = Math.max(0, from - CHUNK / 2);
    let live = true;
    f.slice(start, start + CHUNK).arrayBuffer()
      .then((buf) => { if (live) win = { file: f, start, bytes: new Uint8Array(buf) }; })
      .catch(() => { if (live) readError = 'Could not read the file. It may have been moved or changed.'; });
    return () => { live = false; };
  });
  let readError = $state('');

  const byteAt = (o: number) => (win && o >= win.start && o < win.start + win.bytes.length ? win.bytes[o - win.start] : null);

  // Selected bytes for the inspector (read directly, independent of the scroll window).
  let selBytes = $state(new Uint8Array());
  $effect(() => {
    const f = file, o = sel;
    if (!f) return;
    let live = true;
    f.slice(o, o + 8).arrayBuffer().then((b) => { if (live) selBytes = new Uint8Array(b); }).catch(() => {});
    return () => { live = false; };
  });
  const values = $derived(decodeValues(selBytes));

  function scrollToRow(row: number) {
    if (!scroller) return;
    scroller.scrollTop = scrollFor(sc, row, VIEW_H);
    scrollTop = scroller.scrollTop;
  }
  function select(o: number) {
    if (!file || !file.size) return;
    sel = Math.max(0, Math.min(file.size - 1, o));
    const row = Math.floor(sel / 16);
    if (row < first || (scrollTop % ROW_H && !scaled && row === first)) scrollToRow(row);
    else if (row >= first + VIEW_ROWS) scrollToRow(row - VIEW_ROWS + 1);
  }

  const gotoOffset = $derived(parseOffset(s.goto));
  const gotoError = $derived(s.goto.trim() && file ? (gotoOffset === null ? 'Enter a decimal offset, or hex like 0x1F0.' : gotoOffset >= file.size ? `The file ends at ${fmtInt(file.size - 1)}.` : '') : '');
  $effect(() => {
    if (file && gotoOffset !== null && gotoOffset < file.size) {
      const o = gotoOffset;
      sel = o;
      queueMicrotask(() => scrollToRow(Math.floor(o / 16)));
    }
  });

  function onkey(e: KeyboardEvent) {
    const step: Record<string, number> = {
      ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16, PageUp: -16 * VIEW_ROWS, PageDown: 16 * VIEW_ROWS,
    };
    if (e.key in step) select(sel + step[e.key]);
    else if (e.key === 'Home') select(e.ctrlKey || e.metaKey ? 0 : sel - (sel % 16));
    else if (e.key === 'End') select(e.ctrlKey || e.metaKey ? Infinity : sel - (sel % 16) + 15);
    else return;
    e.preventDefault();
  }
  function onclick(e: MouseEvent) {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-o]');
    if (el) select(Number(el.dataset.o));
  }

  const printable = (x: number) => (x >= 0x20 && x < 0x7f ? String.fromCharCode(x) : '.');
  const hx = (n: number, w = 2) => n.toString(16).padStart(w, '0');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="File" onfiles={open} hint="Any type and size. Only the visible part is read." />
    <TextField label="Go to offset" bind:value={s.goto} mono placeholder="0x1F0 or 496" error={gotoError} hint="Decimal, or hex with 0x." />
    {#if file && file.size}
      <div class="grid gap-2">
        <p class="label">Selected bytes</p>
        <p class="text-sm" aria-live="polite">
          Offset <span class="font-mono">0x{hx(sel, 8)}</span> ({fmtInt(sel)}):
          {#if selBytes.length}<span class="font-mono">0x{hx(selBytes[0])}</span>, binary <span class="font-mono">{selBytes[0].toString(2).padStart(8, '0')}</span>{/if}
        </p>
        <div class="overflow-x-auto rounded-lg border border-line">
          <table class="w-full text-sm">
            <caption class="sr-only">Values at the selected offset</caption>
            <thead class="bg-subtle text-fg-2 text-[13px]"><tr><th scope="col" class="px-3 py-1.5 text-left font-medium">Type</th><th scope="col" class="px-3 py-1.5 text-right font-medium">Little endian</th><th scope="col" class="px-3 py-1.5 text-right font-medium">Big endian</th></tr></thead>
            <tbody>
              {#each values as v (v.label)}
                <tr class="border-t border-line"><th scope="row" class="px-3 py-1.5 text-left font-mono font-normal">{v.label}</th><td class="px-3 py-1.5 text-right font-mono tabular break-all">{v.le}</td><td class="px-3 py-1.5 text-right font-mono tabular break-all">{v.be}</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !file}
      <div class="card p-5 text-fg-2">Choose a file to see its bytes in hex and ASCII. Click a byte, or use the arrow keys, to read it as integers and floats. The file is read in this tab and never uploaded.</div>
    {:else if readError}
      <div class="card p-5 text-fg-2" role="status">{readError}</div>
    {:else if !file.size}
      <div class="card p-5 text-fg-2" role="status">{file.name} is empty (0 bytes).</div>
    {:else}
      <div class="card overflow-hidden">
        <p class="px-4 py-2.5 border-b border-line text-sm font-semibold break-all">{file.name} · {fmtBytes(file.size)} · {fmtInt(sc.rows)} rows</p>
        <div class="overflow-x-auto">
          <div class="min-w-[39rem] font-mono text-[13px]">
            <div class="flex gap-4 px-4 h-8 items-center bg-subtle text-fg-3 border-b border-line" aria-hidden="true">
              <span class="w-[8ch]">Offset</span>
              <span class="flex">{#each Array.from({ length: 16 }, (_, i) => i) as i (i)}<span class="w-[3ch] text-center {i === 8 ? 'ml-[1ch]' : ''}">{hx(i)}</span>{/each}</span>
              <span>ASCII</span>
            </div>
            <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
            <div bind:this={scroller} class="relative overflow-y-auto overflow-x-hidden outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
              style:height="{VIEW_H}px" tabindex="0" role="region" aria-label="Hex view. Arrow keys move the selection; Page Up and Page Down jump a screen."
              onscroll={(e) => (scrollTop = e.currentTarget.scrollTop)} onkeydown={onkey} {onclick}>
              <div style:height="{scrollHeight(sc)}px"></div>
              <div class="absolute left-0 right-0" style:top="{scaled ? scrollTop : first * ROW_H}px">
                {#each shown as r (r)}
                  <div class="flex gap-4 px-4 items-center" style:height="{ROW_H}px">
                    <span class="w-[8ch] text-fg-3">{hx(r * 16, 8)}</span>
                    <span class="flex">
                      {#each Array.from({ length: 16 }, (_, i) => r * 16 + i) as o, i (o)}
                        {@const v = o < file.size ? byteAt(o) : null}
                        <span data-o={o < file.size ? o : undefined} class="w-[3ch] text-center rounded-sm cursor-default {i === 8 ? 'ml-[1ch]' : ''} {o === sel ? 'bg-primary text-on-primary' : v === 0 ? 'text-fg-3' : ''}">{o >= file.size ? '' : v === null ? '··' : hx(v)}</span>
                      {/each}
                    </span>
                    <span class="flex whitespace-pre">
                      {#each Array.from({ length: 16 }, (_, i) => r * 16 + i) as o (o)}
                        {#if o < file.size}
                          {@const v = byteAt(o)}
                          <span data-o={o} class="w-[1ch] text-center {o === sel ? 'bg-primary text-on-primary' : v === null || v < 0x20 || v >= 0x7f ? 'text-fg-3' : ''}">{v === null ? ' ' : printable(v)}</span>
                        {/if}
                      {/each}
                    </span>
                  </div>
                {/each}
              </div>
            </div>
          </div>
        </div>
      </div>
    {/if}
  </div>
</div>
