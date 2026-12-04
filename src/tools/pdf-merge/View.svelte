<script lang="ts">
  import { onMount } from 'svelte';
  import type { PDFDocument } from '@cantoo/pdf-lib';
  import FileDrop from '../../components/FileDrop.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Output from '../pdf-organizer/Output.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtBytes } from '../../lib/files';
  import { iTrash, iSwap } from '../../lib/icons';
  import { keepMoveFocus } from '../../lib/move-focus';
  import { errorMessage } from '../pdf-viewer/pdfjs';
  import { interleavePlan, mergePlan, move, plural, stem, type OutPdf } from '../pdf-organizer/logic';
  import { buildFromPlan, loadPdf, savePdf, pdfBlob } from '../pdf-organizer/pages';
  import { isPasswordError, isPdfName, MAX_FILES, MAX_TOTAL_PAGES } from './logic';

  let { slug, mode = 'merge', initial = [] }: { slug: string; mode?: string; initial?: File[] } = $props();
  const inter = mode === 'interleave';
  const s = toolState(slug, { reverseBack: true }, () => { out = null; error = ''; });

  type Item = { id: number; file: File; pages: number | null; error: string };
  let items = $state.raw<Item[]>([]);
  const docs = new Map<number, PDFDocument>(); // parsed files, by item id (not reactive)
  let nextId = 1;
  let reading = $state(0);
  let out = $state.raw<{ files: OutPdf[]; key: string } | null>(null);
  let busy = $state(false);
  let error = $state('');
  let notice = $state('');
  let moved = $state('');

  const ok = $derived(items.filter((i) => i.pages !== null));
  const totalPages = $derived(ok.reduce((a, i) => a + (i.pages ?? 0), 0));
  const key = $derived(`${items.map((i) => i.id).join(',')}|${s.reverseBack}`);
  const ready = $derived(!reading && (inter ? items.length === 2 && ok.length === 2 : ok.length >= 2 && ok.length === items.length) && totalPages <= MAX_TOTAL_PAGES);
  const BUTTON = inter ? 'Interleave' : 'Merge files';

  async function add(files: File[]) {
    notice = '';
    const fresh: Item[] = [];
    for (const file of files) {
      if (!isPdfName(file.name, file.type)) { notice = `${file.name} is not a PDF, so it was skipped.`; continue; }
      fresh.push({ id: nextId++, file, pages: null, error: '' });
    }
    let next = [...items, ...fresh];
    if (inter && next.length > 2) { next = next.slice(-2); notice = 'Interleave uses two files: the fronts and the backs. The last two you chose are used.'; }
    if (next.length > MAX_FILES) { next = next.slice(0, MAX_FILES); notice = `Up to ${MAX_FILES} files can be combined at once.`; }
    for (const id of docs.keys()) if (!next.some((i) => i.id === id)) docs.delete(id);
    items = next;
    out = null;
    reading += fresh.length;
    for (const it of fresh) {
      let patch: Partial<Item>;
      try {
        const doc = await loadPdf(new Uint8Array(await it.file.arrayBuffer()));
        docs.set(it.id, doc);
        patch = { pages: doc.getPageCount() };
      } catch (e) {
        patch = { error: isPasswordError(errorMessage(e)) ? 'Password-protected. Remove the password with PDF Unlock first.' : 'Could not be read as a PDF.' };
        // Also in the status line, so screen readers hear it (the row text is not announced).
        notice = [notice, `${it.file.name}: ${patch.error}`].filter(Boolean).join(' ');
      }
      items = items.map((i) => (i.id === it.id ? { ...i, ...patch } : i));
      reading--;
    }
  }

  function remove(id: number) { items = items.filter((i) => i.id !== id); docs.delete(id); out = null; notice = ''; }
  function shift(index: number, by: number) { items = move(items, index, index + by); }
  function arrow(e: Event, index: number, by: number) {
    shift(index, by);
    moved = `Moved ${items[index + by].file.name} to position ${index + by + 1}`;
    keepMoveFocus(e, by < 0);
  }
  function sortByName() { items = [...items].sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true })); }

  async function run() {
    if (!ready) return;
    const list = items, k = key;
    busy = true; error = ''; out = null;
    try {
      const sources = list.map((i) => docs.get(i.id)!);
      const counts = list.map((i) => i.pages ?? 0);
      const plan = inter ? interleavePlan(counts[0], counts[1], s.reverseBack) : mergePlan(counts);
      const doc = await buildFromPlan(sources, plan);
      const name = `${stem(list[0].file.name)}-${inter ? 'interleaved' : 'merged'}.pdf`;
      out = { files: [{ name, blob: pdfBlob(await savePdf(doc)), pages: plan.length }], key: k };
    } catch (e) {
      error = errorMessage(e);
    } finally {
      busy = false;
    }
  }

  onMount(() => { add(initial); });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="PDF files" multiple accept="application/pdf,.pdf" onfiles={add} compact={items.length > 0}
      hint={inter ? 'Two PDFs: the front pages, then the back pages.' : 'Two or more PDFs. Add more at any time.'} />
    {#if notice}<p class="hint" role="status">{notice}</p>{/if}
    <p class="sr-only" aria-live="polite">{moved}</p>
    {#if items.length}
      <ol class="grid gap-2" aria-label={inter ? 'Front and back files' : 'Files in merge order'}>
        {#each items as it, i (it.id)}
          <li class="flex items-center gap-1 rounded-lg border border-line p-2">
            <span class="w-6 shrink-0 text-center text-sm font-semibold text-fg-2 tabular">{inter ? (i === 0 ? 'F' : 'B') : i + 1}</span>
            <div class="min-w-0 flex-1 text-sm">
              <p class="font-medium [overflow-wrap:anywhere]">{it.file.name}</p>
              <p class="text-xs {it.error ? 'text-danger' : 'text-fg-3'} tabular">
                {#if inter}{i === 0 ? 'Front pages' : 'Back pages'} · {/if}{it.error || (it.pages === null ? 'Reading…' : plural(it.pages, 'page'))} · {fmtBytes(it.file.size)}
              </p>
            </div>
            {#if !inter}
              <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Move {it.file.name} up" disabled={i === 0} onclick={(e) => arrow(e, i, -1)}>
                <span class="text-[16px] flex" aria-hidden="true">↑</span>
              </button>
              <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Move {it.file.name} down" disabled={i === items.length - 1} onclick={(e) => arrow(e, i, 1)}>
                <span class="text-[16px] flex" aria-hidden="true">↓</span>
              </button>
            {/if}
            <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="Remove {it.file.name}" onclick={() => remove(it.id)}>
              <span class="text-[16px] flex">{@html iTrash}</span>
            </button>
          </li>
        {/each}
      </ol>
      <div class="flex flex-wrap gap-2">
        {#if inter}
          <button type="button" class="btn btn-secondary btn-sm" disabled={items.length !== 2} onclick={() => shift(0, 1)}>
            <span class="text-[16px] flex">{@html iSwap}</span>Swap front and back
          </button>
        {:else}
          <button type="button" class="btn btn-secondary btn-sm" disabled={items.length < 2} onclick={sortByName}>Sort by name</button>
        {/if}
      </div>
    {/if}
    {#if inter}
      <Toggle label="Back pages are in reverse order" bind:checked={s.reverseBack}
        hint="On for a stack that was flipped over and scanned again: its first page is the back of the last sheet." />
    {/if}
    <button type="button" class="btn btn-primary justify-self-start" disabled={!ready || busy} onclick={run}>{BUTTON}</button>
    {#if totalPages > MAX_TOTAL_PAGES}<p class="hint-error" role="alert">Together these files have {plural(totalPages, 'page')}; the limit is {MAX_TOTAL_PAGES.toLocaleString('en-US')}.</p>{/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if busy}
      <div class="card p-5 text-sm text-fg-2" role="status">{inter ? 'Interleaving' : 'Merging'} {plural(totalPages, 'page')}…</div>
    {:else if error}
      <div class="card p-5 text-fg-2" role="alert">{error}</div>
    {:else if out}
      <Output files={out.files} stale={out.key !== key ? `Press ${BUTTON} again to apply them.` : ''} />
    {:else}
      <div class="card p-5 grid gap-2 text-sm text-fg-2">
        {#if inter}
          <p class="font-medium text-fg">{ready ? 'Ready. Press Interleave.' : 'Choose the front scans and the back scans.'}</p>
          <p>Pages are combined as front 1, back 1, front 2, back 2… Extra pages in either file go at the end.</p>
        {:else}
          <p class="font-medium text-fg">{ready ? `Ready: ${plural(ok.length, 'file')}, ${plural(totalPages, 'page')}.` : 'Choose two or more PDFs.'}</p>
          <p>Files are joined in the order of the list. Use the arrows to change it.</p>
        {/if}
        <p>Everything runs in this tab; the files are never uploaded.</p>
      </div>
    {/if}
  </div>
</div>
