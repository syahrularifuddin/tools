<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug }: { slug: string } = $props();
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug }}
  empty="Choose a PDF to see all its pages as thumbnails. Drag them into a new order, rotate, duplicate or delete them, add blank pages, then save a new PDF." />
