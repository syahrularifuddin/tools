<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug }: { slug: string } = $props();
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug }}
  empty="Choose a PDF to find the pictures stored inside it. Each one is saved as a PNG at its own size, one by one or all as a ZIP." />
