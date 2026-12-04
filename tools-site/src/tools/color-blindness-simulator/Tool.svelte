<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { onMount, type Component } from 'svelte';

  let { slug, focus = 'palette' }: { slug: string; focus?: string } = $props();
  // Only the colour-vision option is stored; the image view falls back to defaults for the rest.
  // svelte-ignore state_referenced_locally
  const s = toolState(slug, { effect: 'cvd', strength: 100, cvd_type: 'deuteranopia', colors: '#d62728, #2ca02c, #1f77b4, #ff7f0e, #9467bd, #8c564b' });
  let Palette = $state<Component<{ s: { colors: string } }> | null>(null);
  onMount(() => { import('./Palette.svelte').then((m) => (Palette = m.default)); });
</script>

{#snippet palette()}
  {#if Palette}<Palette {s} />{:else}<div class="card p-5 text-fg-2" role="status">Loading the palette checker…</div>{/if}
{/snippet}

{#snippet image()}
  <Shell label="Image" hint="A screenshot, chart, map or photo. PNG, JPEG, WebP, GIF, BMP, AVIF or SVG." load={() => import('../image-effects/View.svelte')}
    view={{ s, only: ['cvd'] }}
    empty="Choose a screenshot, chart or photo to see it as someone with a colour vision deficiency would. Switch the vision type to compare; the simulated image can be downloaded. Nothing is uploaded." />
{/snippet}

<div class="grid gap-8">
  {#if focus === 'image'}
    {@render image()}
    {@render palette()}
  {:else}
    {@render palette()}
    <section class="grid gap-3">
      <h2 class="text-lg font-bold">Check an image</h2>
      {@render image()}
    </section>
  {/if}
</div>
