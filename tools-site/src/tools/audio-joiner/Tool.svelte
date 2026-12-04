<script lang="ts" module>
  export const HINT = 'Add two or more clips; you can add more later. Up to 30 minutes each.';
</script>

<script lang="ts">
  import Lazy from '../audio-editor/Lazy.svelte';
  let { slug }: { slug: string } = $props();
  const empty = 'Choose the clips to join. They play in the order listed; use the arrows to reorder. Different sample rates and mono/stereo clips are converted to match.';
</script>

<Lazy load={() => import('./Editor.svelte')} props={{ slug, empty }} {empty} label="Audio files" multiple hint={HINT} />
