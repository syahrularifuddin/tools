<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug }: { slug: string } = $props();
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug }}
  empty='Choose a PDF, pick a page and drag over the part you want. It is saved as a PNG at the resolution you choose.' />
