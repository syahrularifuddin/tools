<script lang="ts">
  // Thin island: the studio (parser, panels, chart, exporters) is one lazy chunk so the page starts small.
  import { onMount, type Component } from 'svelte';
  let props: { slug: string; view?: string; source?: string; delimiter?: string; to?: string; outDelim?: string; create?: boolean } = $props();
  let Studio = $state<Component<typeof props> | null>(null);
  let failed = $state(false);
  onMount(() => { import('./Studio.svelte').then((m) => (Studio = m.default)).catch(() => (failed = true)); });
</script>

{#if Studio}
  <Studio {...props} />
{:else}
  <div class="card p-5 text-fg-2" role="status">{failed ? 'The tool failed to load. Reload the page.' : 'Loading…'}</div>
{/if}
