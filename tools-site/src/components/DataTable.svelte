<script lang="ts">
  import { iDownload } from '../lib/icons';
  // Scrollable table with a sticky header and optional local CSV export.
  // `rows` hold display strings; `csvRows` (optional) hold raw values for export.
  type Col = { key: string; label: string; align?: 'left' | 'right' };
  let { columns, rows, csvRows, filename = '', caption, maxHeight = '28rem' }: {
    columns: Col[]; rows: Record<string, string | number>[]; csvRows?: Record<string, string | number>[];
    filename?: string; caption: string; maxHeight?: string;
  } = $props();
  async function exportCsv() {
    const src = csvRows ?? rows;
    // Loaded on click: most pages show a table but few exports are used.
    const { toCsv, downloadText } = await import('../lib/download');
    downloadText(toCsv([columns.map((c) => c.label), ...src.map((r) => columns.map((c) => r[c.key] ?? ''))]), filename, 'text/csv');
  }
</script>

<div class="card overflow-hidden">
  <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
    <p class="text-sm font-semibold">{caption}</p>
    {#if filename}
      <button type="button" class="btn btn-ghost btn-sm" onclick={exportCsv}><span class="text-[15px] flex">{@html iDownload}</span><span>CSV</span></button>
    {/if}
  </div>
  <div class="overflow-auto" style:max-height={maxHeight} tabindex="0" role="region" aria-label={caption}>
    <table class="w-full text-sm">
      <caption class="sr-only">{caption}</caption>
      <thead class="sticky top-0 bg-subtle text-fg-2 text-[13px]">
        <tr>{#each columns as c (c.key)}<th scope="col" class="px-4 py-2 font-medium whitespace-nowrap {c.align === 'right' ? 'text-right' : 'text-left'}">{c.label}</th>{/each}</tr>
      </thead>
      <tbody>
        {#each rows as r, i (i)}
          <tr class="border-t border-line">
            {#each columns as c (c.key)}<td class="px-4 py-2 whitespace-nowrap {c.align === 'right' ? 'text-right' : ''}">{r[c.key]}</td>{/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>
