<script lang="ts" generics="P extends Record<string, unknown>">
  // Up-front stand-in for the PDF tools (keeps the page under the JS budget): a file picker and
  // the empty state. The tool's view, pdf.js loader and everything else load with the first file,
  // which the view receives as `initial` (pass it on to PdfOpen's `initial`).
  // `start` adds a button that opens the view without a file (tools that also take typed text).
  import type { Component } from 'svelte';
  import FileDrop from '../../components/FileDrop.svelte';

  type View = Component<P & { initial: File[] }>;
  let {
    load, props, empty, label = 'PDF file', multiple = false, accept = 'application/pdf,.pdf',
    hint = 'PDF, up to 500 pages.', start = '',
  }: {
    load: () => Promise<{ default: View }>; props: P; empty: string; label?: string;
    multiple?: boolean; accept?: string; hint?: string; start?: string;
  } = $props();
  let V = $state.raw<View | null>(null);
  let initial = $state.raw<File[]>([]);
  let busy = $state(false);
  let error = $state('');
  async function open(files: File[]) {
    initial = files; error = ''; busy = true;
    try { V = (await load()).default; } catch { error = 'Part of this tool failed to load. Reload the page and try again.'; }
    busy = false;
  }
</script>

{#if V}
  <V {...props} {initial} />
{:else}
  <div class="grid gap-4 min-w-0 max-w-2xl">
    <FileDrop {label} {multiple} {accept} {hint} onfiles={open} />
    {#if start}
      <div><button type="button" class="btn btn-secondary" onclick={() => open([])}>{start}</button></div>
    {/if}
    <p class="text-[13px] min-h-5 {error ? 'text-danger' : 'text-fg-2'}" aria-live="polite">{error || (busy ? 'Loading the tool…' : '')}</p>
    <div class="card p-5 text-fg-2">{empty}</div>
  </div>
{/if}
