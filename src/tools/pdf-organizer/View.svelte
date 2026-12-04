<script lang="ts">
  import { tick } from 'svelte';
  import PdfOpen from '../pdf-viewer/PdfOpen.svelte';
  import Output from './Output.svelte';
  import Page from './Page.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { destroy, errorMessage, type Opened } from '../pdf-viewer/pdfjs';
  import { addRotation, move, plural, shiftSelected, stem, type OutPdf, type Rotation } from './logic';
  import { buildFromPlan, loadPdf, savePdf, pdfBlob } from './pages';

  let { slug, initial = [] }: { slug: string; initial?: File[] } = $props();
  toolState(slug, {}, () => { if (src) start(src.doc.numPages); });

  type Item = { id: number; page: number | null; rotate: Rotation };
  let src = $state.raw<Opened | null>(null);
  let items = $state.raw<Item[]>([]);
  let sel = $state.raw(new Set<number>());
  let nextId = 1;
  let dragId = 0;
  let grid = $state<HTMLElement>();
  let out = $state.raw<{ files: OutPdf[]; key: string } | null>(null);
  let busy = $state(false);
  let error = $state('');

  const key = $derived(items.map((i) => `${i.id}:${i.rotate}`).join(','));
  const nSel = $derived(items.filter((i) => sel.has(i.id)).length);
  const allSelected = $derived(nSel > 0 && nSel === items.length);
  const realPages = $derived(items.filter((i) => i.page !== null).length);

  function start(n: number) {
    items = Array.from({ length: n }, (_, i) => ({ id: nextId++, page: i + 1, rotate: 0 as Rotation }));
    sel = new Set(); out = null; error = '';
  }

  function onclear() {
    destroy(src?.doc); src = null; items = []; sel = new Set(); out = null; error = '';
  }
  async function onopen(o: Opened) {
    await destroy(src?.doc);
    src = o;
    start(o.doc.numPages);
  }

  const isSel = (i: Item) => sel.has(i.id);
  async function focusCard(id: number) {
    await tick();
    grid?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus();
  }

  function toggle(id: number) {
    const s = new Set(sel);
    if (s.has(id)) s.delete(id); else s.add(id);
    sel = s;
  }
  function rotateSel(by: number) { items = items.map((i) => (sel.has(i.id) ? { ...i, rotate: addRotation(i.rotate, by) } : i)); }
  function duplicateSel() {
    items = items.flatMap((i) => (sel.has(i.id) ? [i, { ...i, id: nextId++ }] : [i]));
  }
  function insertBlank() {
    let at = items.length;
    items.forEach((i, k) => { if (sel.has(i.id)) at = k + 1; });
    const blank: Item = { id: nextId++, page: null, rotate: 0 };
    items = [...items.slice(0, at), blank, ...items.slice(at)];
    focusCard(blank.id);
  }
  function deleteSel() {
    if (allSelected) return;
    const idx = items.findIndex(isSel);
    items = items.filter((i) => !sel.has(i.id));
    sel = new Set();
    const next = items[Math.min(idx, items.length - 1)];
    if (next) focusCard(next.id);
  }
  function shift(by: -1 | 1) {
    items = shiftSelected(items, isSel, by);
    const first = items.find(isSel);
    if (first) focusCard(first.id);
  }

  function onkey(e: KeyboardEvent, it: Item, index: number) {
    const k = e.key;
    if (e.altKey && (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'ArrowRight' || k === 'ArrowDown')) {
      e.preventDefault();
      if (!sel.has(it.id)) sel = new Set([it.id]);
      shift(k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1);
    } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault();
      const next = items[index + (k === 'ArrowLeft' ? -1 : 1)];
      if (next) focusCard(next.id);
    } else if (k === 'Delete' || k === 'Backspace') {
      e.preventDefault();
      if (!sel.has(it.id)) sel = new Set([it.id]);
      deleteSel();
    } else if (k === 'r' || k === 'R') {
      e.preventDefault();
      items = items.map((i) => (i.id === it.id ? { ...i, rotate: addRotation(i.rotate, k === 'R' ? -90 : 90) } : i));
    }
  }

  function dropOn(targetId: number) {
    const from = items.findIndex((i) => i.id === dragId);
    const to = items.findIndex((i) => i.id === targetId);
    if (from >= 0 && to >= 0 && from !== to) items = move(items, from, to);
    dragId = 0;
  }

  async function apply() {
    if (!src || !realPages) return;
    const o = src, k = key, list = items;
    busy = true; error = ''; out = null;
    try {
      const pdf = await loadPdf(o.bytes, o.password);
      const doc = await buildFromPlan([pdf], list.map((i) => ({ page: i.page === null ? null : i.page - 1, rotate: i.rotate })));
      if (src === o) out = { files: [{ name: `${stem(o.file.name)}-organized.pdf`, blob: pdfBlob(await savePdf(doc)), pages: list.length }], key: k };
    } catch (e) {
      error = errorMessage(e);
    } finally {
      busy = false;
    }
  }
</script>

<div class="grid gap-4 min-w-0">
  <div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
    <div class="card p-5"><PdfOpen {initial} {onopen} {onclear} /></div>
    <div class="grid gap-4 min-w-0">
      {#if busy}
        <div class="card p-5 text-sm text-fg-2" role="status">Building the new PDF…</div>
      {:else if error}
        <div class="card p-5 text-fg-2" role="alert">{error}</div>
      {:else if out && src}
        <Output files={out.files} from={{ pages: src.doc.numPages, size: src.file.size }}
          stale={out.key !== key ? 'Press Apply changes again to include them.' : ''}
          note={src.password ? 'The new file has no password.' : ''} />
      {:else}
        <div class="card p-5 grid gap-2 text-sm text-fg-2">
          <p class="font-medium text-fg">{src ? 'Arrange the pages, then press Apply changes.' : 'Open a PDF to see its pages.'}</p>
          <p>Click pages to select them, then rotate, duplicate, move or delete them with the buttons. Drag a page onto another to move it there.</p>
          <p>Keys on a focused page: <kbd class="kbd">←</kbd> <kbd class="kbd">→</kbd> next page, <kbd class="kbd">Alt</kbd>+<kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd> move it, <kbd class="kbd">R</kbd> rotate (<kbd class="kbd">Shift</kbd>+<kbd class="kbd">R</kbd> back), <kbd class="kbd">Delete</kbd> remove.</p>
        </div>
      {/if}
    </div>
  </div>

  {#if src}
    <div class="card p-3 lg:sticky lg:top-16 z-10 grid gap-2" role="toolbar" aria-label="Page actions">
      <div class="flex flex-wrap items-center gap-2">
        <span class="text-sm text-fg-2 tabular mr-1" aria-live="polite">{nSel ? `${plural(nSel, 'page')} selected` : `${plural(items.length, 'page')}`}</span>
        <button type="button" class="btn btn-ghost btn-sm" onclick={() => (sel = allSelected ? new Set() : new Set(items.map((i) => i.id)))}>{allSelected ? 'Clear selection' : 'Select all'}</button>
        <button type="button" class="btn btn-secondary btn-sm" disabled={!nSel} onclick={() => rotateSel(-90)}>Rotate left</button>
        <button type="button" class="btn btn-secondary btn-sm" disabled={!nSel} onclick={() => rotateSel(90)}>Rotate right</button>
        <button type="button" class="btn btn-secondary btn-sm" disabled={!nSel} onclick={() => shift(-1)}>Move earlier</button>
        <button type="button" class="btn btn-secondary btn-sm" disabled={!nSel} onclick={() => shift(1)}>Move later</button>
        <button type="button" class="btn btn-secondary btn-sm" disabled={!nSel} onclick={duplicateSel}>Duplicate</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick={insertBlank}>Insert blank</button>
        <button type="button" class="btn btn-secondary btn-sm" disabled={!nSel || allSelected} title={allSelected ? 'Keep at least one page' : undefined} onclick={deleteSel}>Delete</button>
        <button type="button" class="btn btn-primary btn-sm sm:ml-auto" disabled={busy || !realPages} onclick={apply}>Apply changes</button>
      </div>
    </div>

    <ol bind:this={grid} class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2" aria-label="Pages in their new order">
      {#each items as it, i (it.id)}
        <li class="min-w-0">
          <Page doc={src.doc} page={it.page} rotate={it.rotate} position={i + 1} id={it.id} selected={sel.has(it.id)}
            ontoggle={() => toggle(it.id)} onkey={(e) => onkey(e, it, i)}
            ondragstart={() => (dragId = it.id)} ondrop={() => dropOn(it.id)} />
        </li>
      {/each}
    </ol>
  {/if}
</div>
