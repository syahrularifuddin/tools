<script lang="ts">
  import type { Snippet } from 'svelte';
  import CopyButton from './CopyButton.svelte';
  // Headline result. `value` is already formatted. `copy` defaults to value.
  let { label, value, sub = '', copy, size = 'lg', tone = 'default', children }: {
    label: string; value: string; sub?: string; copy?: string | null; size?: 'lg' | 'md' | 'sm';
    tone?: 'default' | 'primary'; children?: Snippet;
  } = $props();
  const copyTextValue = $derived(copy === undefined ? value : copy);
</script>

<div class="rounded-lg border p-4 sm:p-5 min-w-0 {tone === 'primary' ? 'bg-tint border-primary/20' : 'bg-surface border-line'}">
  <div class="flex items-start justify-between gap-3">
    <p class="min-w-0 [overflow-wrap:anywhere] text-[13px] font-medium text-fg-2">{label}</p>
    {#if copyTextValue}<CopyButton text={copyTextValue} iconOnly label="Copy {label}" />{/if}
  </div>
  <output aria-live="polite" class="block mt-1 font-bold tracking-tight break-words tabular
    {size === 'lg' ? 'text-[clamp(1.6rem,5vw,2.1rem)] leading-tight' : size === 'md' ? 'text-2xl' : 'text-lg'}
    {tone === 'primary' ? 'text-primary' : ''}">{value}</output>
  {#if sub}<p class="mt-1 text-[13px] text-fg-2">{sub}</p>{/if}
  {@render children?.()}
</div>
