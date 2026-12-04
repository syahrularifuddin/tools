<script lang="ts">
  import CopyButton from '../../components/CopyButton.svelte';
  // Several generated strings: one per line, scrolls inside the card, "Copy all" copies them newline-separated.
  let { label, values }: { label: string; values: string[] } = $props();
</script>

<div class="rounded-lg border p-4 sm:p-5 min-w-0 bg-tint border-primary/20">
  <div class="flex items-start justify-between gap-3">
    <p class="text-[13px] font-medium text-fg-2">{label}</p>
    <CopyButton text={values.join('\n')} label="Copy all" small />
  </div>
  <div role="region" tabindex="0" aria-label={label} class="mt-2 max-h-[28rem] overflow-auto rounded-md">
    <ol class="grid gap-1.5" aria-live="polite">
      {#each values as v, i (i)}<li class="font-mono text-sm break-all rounded-md bg-surface border border-line px-2.5 py-1.5">{v}</li>{/each}
    </ol>
  </div>
</div>
