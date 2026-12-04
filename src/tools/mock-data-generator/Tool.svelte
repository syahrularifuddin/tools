<script lang="ts">
  // Thin island: the generator (word lists, writers) is a lazy chunk so the page starts small.
  import { onMount, type Component } from 'svelte';
  let props: { slug: string; format?: string } = $props();
  let Generator = $state<Component<typeof props> | null>(null);
  let failed = $state(false);
  onMount(() => { import('./Generator.svelte').then((m) => (Generator = m.default)).catch(() => (failed = true)); });
</script>

{#if Generator}
  <Generator {...props} />
{:else}
  <div class="card p-5 text-fg-2" role="status">{failed ? 'The tool failed to load. Reload the page.' : 'Loading…'}</div>
{/if}
