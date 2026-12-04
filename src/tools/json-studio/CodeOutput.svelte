<script lang="ts" module>
  import { fmt } from '../../lib/num';
  /** "512 B", "12.3 kB", "4.1 MB" (decimal units, like lib/files fmtBytes, without pulling in that module). */
  export const fmtSize = (n: number) => (n < 1e3 ? `${n} B` : n < 1e6 ? `${fmt(n / 1e3, { max: 1 })} kB` : `${fmt(n / 1e6, { max: 1 })} MB`);
</script>

<script lang="ts">
  // Read-only result text with Copy and Download, or a precise error. Shared by the B4 tools.
  import CopyButton from '../../components/CopyButton.svelte';
  import { downloadText } from '../../lib/download';
  import { iDownload } from '../../lib/icons';
  import type { Problem } from './logic';
  let { label, text = '', filename = '', mime = 'text/plain', problem = null, busy = false }: {
    label: string; text?: string; filename?: string; mime?: string; problem?: Problem | null; busy?: boolean;
  } = $props();
  const bytes = $derived(text.length > 2_000_000 ? text.length : new TextEncoder().encode(text).length);
</script>

{#if problem}
  <div class="card p-5 grid gap-2 min-w-0 border-danger/40" role="status">
    <p class="font-semibold text-danger">{problem.line ? `Line ${problem.line}, column ${problem.col}` : 'Problem'}</p>
    <p class="text-fg-2 [overflow-wrap:anywhere]">{problem.message}</p>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (scrollable code must be keyboard-reachable) -->
    {#if problem.frame}<pre class="rounded-md bg-subtle p-3 font-mono text-[13px] overflow-x-auto" tabindex="0" role="region" aria-label="Where the problem is">{problem.frame}</pre>{/if}
  </div>
{:else}
  <div class="card min-w-0">
    <div class="flex flex-wrap items-center gap-2 px-4 py-2 border-b border-line">
      <p class="text-sm font-semibold mr-auto">{label} <span class="font-normal text-fg-3 tabular">{busy ? 'Working…' : fmtSize(bytes)}</span></p>
      <CopyButton {text} small />
      {#if filename}
        <button type="button" class="btn btn-ghost btn-sm" disabled={!text} onclick={() => downloadText(text, filename, mime)}>
          <span class="text-[15px] flex" aria-hidden="true">{@html iDownload}</span>Download
        </button>
      {/if}
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (scrollable code must be keyboard-reachable) -->
    <pre class="p-4 overflow-auto max-h-[36rem] font-mono text-[13px] leading-relaxed whitespace-pre" tabindex="0" role="region" aria-label={label}>{text}</pre>
  </div>
{/if}
