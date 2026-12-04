<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug }: { slug: string } = $props();
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug }} label="First PDF"
  empty='Choose the first PDF, then the second. Pages are compared side by side, overlaid, and scored by how many pixels differ.' />
