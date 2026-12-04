<script lang="ts">
  // A card of label / value rows, each with a copy button. Shared by several Date & time tools.
  import CopyButton from '../../components/CopyButton.svelte';
  let { rows, title = '' }: { rows: { label: string; value: string; mono?: boolean }[]; title?: string } = $props();
</script>

<section class="card overflow-hidden" aria-label={title || undefined}>
  {#if title}<h2 class="px-4 py-2.5 border-b border-line text-sm font-semibold">{title}</h2>{/if}
  <ul class="divide-y divide-line">
    {#each rows as r (r.label)}
      <li class="flex flex-wrap items-center gap-x-3 px-4 py-2 min-h-12">
        <span class="w-full sm:w-32 shrink-0 text-[13px] text-fg-2">{r.label}</span>
        <span class="flex-1 min-w-0 tabular {r.mono === false ? 'break-words' : 'font-mono text-sm break-all'}">{r.value}</span>
        <CopyButton text={r.value === '—' ? '' : r.value} iconOnly label="Copy {r.label}" />
      </li>
    {/each}
  </ul>
</section>
