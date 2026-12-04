<script lang="ts">
  // Native colour picker with its hex value shown: the one colour control for every tool.
  import Field from './Field.svelte';
  let { label, value = $bindable('#000000'), hint = '', class: cls = '' }: {
    label: string; value?: string; hint?: string; class?: string;
  } = $props();
</script>

<Field {label} {hint} class="min-w-0 {cls}">
  {#snippet children({ id, describedby })}
    <span class="flex items-center gap-2 w-full max-w-56 h-11 rounded-sm border border-line-strong bg-surface px-1.5">
      <input {id} type="color" bind:value aria-describedby={describedby} class="h-8 w-10 shrink-0 cursor-pointer rounded-xs bg-transparent" />
      <span class="font-mono text-sm text-fg-2 truncate" aria-hidden="true">{value}</span>
    </span>
  {/snippet}
</Field>
