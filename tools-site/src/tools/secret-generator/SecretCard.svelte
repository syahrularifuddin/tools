<script lang="ts">
  import type { Snippet } from 'svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  // Headline result for long machine strings (keys, passwords, tokens): monospace, wraps anywhere.
  let { label, value, sub = '', children }: { label: string; value: string; sub?: string; children?: Snippet } = $props();
</script>

<div class="rounded-lg border p-4 sm:p-5 min-w-0 bg-tint border-primary/20">
  <div class="flex items-start justify-between gap-3">
    <p class="text-[13px] font-medium text-fg-2">{label}</p>
    <CopyButton text={value} iconOnly label="Copy {label}" />
  </div>
  <output aria-live="polite" class="block mt-1 font-mono text-lg font-semibold text-primary break-all">{value}</output>
  {#if sub}<p class="mt-1 text-[13px] text-fg-2">{sub}</p>{/if}
  {@render children?.()}
</div>
