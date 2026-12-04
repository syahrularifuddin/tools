<script lang="ts">
  // Scrolling preview that renders only the visible rows, so 500k-row files stay smooth.
  // Column widths come from the header and the first rows, so they don't jump while scrolling.
  let { headers, rows: all, align = [], caption, maxCols = 200, maxRows = 200_000 }: {
    headers: string[]; rows: string[][]; align?: ('left' | 'right')[]; caption: string; maxCols?: number; maxRows?: number;
  } = $props();
  // Browsers cap element height (~33M px in Chrome), so very long tables preview their first rows.
  const rows = $derived(all.length > maxRows ? all.slice(0, maxRows) : all);

  const ROW = 36, HEIGHT = 432, OVERSCAN = 8;
  let top = $state(0);
  const cols = $derived(headers.slice(0, maxCols));
  const widths = $derived(cols.map((h, c) => {
    let w = h.length;
    for (let i = 0; i < Math.min(rows.length, 200); i++) w = Math.max(w, rows[i][c]?.length ?? 0);
    return Math.min(32, Math.max(5, w)) + 3;
  }));
  const tableWidth = $derived(widths.reduce((a, b) => a + b, 0) + 7);
  const first = $derived(Math.max(0, Math.floor(top / ROW) - OVERSCAN));
  const last = $derived(Math.min(rows.length, Math.ceil((top + HEIGHT) / ROW) + OVERSCAN));
  const visible = $derived(rows.slice(first, last));
</script>

<div class="card overflow-hidden">
  <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2.5 border-b border-line">
    <p class="text-sm font-semibold">{caption}</p>
    {#if headers.length > maxCols || all.length > maxRows}
      <p class="text-[13px] text-fg-3">Preview: first {Math.min(all.length, maxRows).toLocaleString('en')} rows, {Math.min(headers.length, maxCols)} columns. Exports include everything.</p>
    {/if}
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
  <div class="overflow-auto" style:max-height="{HEIGHT + ROW}px" tabindex="0" role="region" aria-label={caption}
    onscroll={(e) => (top = e.currentTarget.scrollTop)}>
    <table class="text-sm table-fixed" style:width="{tableWidth}ch" style:min-width="100%">
      <caption class="sr-only">{caption}</caption>
      <colgroup><col style:width="7ch" />{#each widths as w, i (i)}<col style:width="{w}ch" />{/each}</colgroup>
      <thead class="sticky top-0 z-[1] bg-subtle text-fg-2 text-[13px]">
        <tr style:height="{ROW}px">
          <th scope="col" class="px-3 font-medium text-right text-fg-3"><span class="sr-only">Row</span>#</th>
          {#each cols as h, c (c)}<th scope="col" class="px-3 font-medium truncate {align[c] === 'right' ? 'text-right' : 'text-left'}" title={h}>{h}</th>{/each}
        </tr>
      </thead>
      <tbody>
        {#if first > 0}<tr aria-hidden="true" style:height="{first * ROW}px"><td colspan={cols.length + 1}></td></tr>{/if}
        {#each visible as r, i (first + i)}
          <tr class="border-t border-line" style:height="{ROW}px">
            <td class="px-3 text-right text-fg-3 tabular">{first + i + 1}</td>
            {#each cols as _, c (c)}
              {@const v = r[c] ?? ''}
              <td class="px-3 truncate {align[c] === 'right' ? 'text-right tabular' : ''}" title={v.length > 30 ? v : undefined}>{v}</td>
            {/each}
          </tr>
        {/each}
        {#if last < rows.length}<tr aria-hidden="true" style:height="{(rows.length - last) * ROW}px"><td colspan={cols.length + 1}></td></tr>{/if}
      </tbody>
    </table>
    {#if !rows.length}<p class="px-4 py-6 text-sm text-fg-3">No rows.</p>{/if}
  </div>
</div>
