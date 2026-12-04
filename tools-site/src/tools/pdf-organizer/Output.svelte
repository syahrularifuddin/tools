<script lang="ts">
  // Result panel shared by the B13 PDF tools: pages before → after, file name(s), size, downloads.
  import ResultCard from '../../components/ResultCard.svelte';
  import { downloadFiles, fmtBytes } from '../../lib/files';
  import { downloadBlob } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import { plural, type OutPdf } from './logic';

  let {
    files, from = null, zipName = 'files.zip', stale = '', note = '', label = 'Result',
  }: {
    files: OutPdf[];
    /** The source, for "3 pages → 2 pages" and "original 12 kB". */
    from?: { pages: number; size: number } | null;
    zipName?: string;
    /** Shown when the options changed after this result was made, e.g. "Press Rotate pages again to apply them." */
    stale?: string;
    note?: string;
    label?: string;
  } = $props();

  const pages = $derived(files.reduce((a, f) => a + (f.pages ?? 0), 0));
  const size = $derived(files.reduce((a, f) => a + f.blob.size, 0));
  const one = $derived(files.length === 1 ? files[0] : null);
  const value = $derived(one ? one.name : `${files.length} files`);
  const sub = $derived([
    from && pages ? `${plural(from.pages, 'page')} → ${plural(pages, 'page')}` : pages ? plural(pages, 'page') : '',
    fmtBytes(size) + (from ? ` (original ${fmtBytes(from.size)})` : ''),
  ].filter(Boolean).join(' · '));
</script>

<ResultCard tone="primary" {label} {value} {sub} copy={null} size="md">
  <div class="mt-3 flex flex-wrap items-center gap-2">
    <button type="button" class="btn btn-primary btn-sm" onclick={() => downloadFiles(files.map((f) => ({ name: f.name, data: f.blob })), zipName)}>
      <span class="text-[16px] flex">{@html iDownload}</span>{one ? 'Download' : 'Download all (ZIP)'}
    </button>
  </div>
  {#if stale}<p class="hint mt-2">Options changed. {stale}</p>{/if}
  {#if note}<p class="hint mt-2">{note}</p>{/if}
</ResultCard>
{#if !one}
  <ul class="card divide-y divide-line">
    {#each files as f (f.name)}
      <li class="flex items-center justify-between gap-3 px-4 py-2.5">
        <div class="min-w-0 text-sm">
          <p class="font-medium break-all">{f.name}</p>
          <p class="text-xs text-fg-3 tabular">{f.pages ? `${plural(f.pages, 'page')} · ` : ''}{fmtBytes(f.blob.size)}</p>
        </div>
        <button type="button" class="btn btn-ghost btn-icon btn-sm shrink-0" aria-label="Download {f.name}" onclick={() => downloadBlob(f.blob, f.name)}>
          <span class="text-[16px] flex">{@html iDownload}</span>
        </button>
      </li>
    {/each}
  </ul>
{/if}
