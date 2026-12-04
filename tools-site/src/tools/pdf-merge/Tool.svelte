<script lang="ts">
  // Loads the tool with the first files; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug, mode = 'merge' }: { slug: string; mode?: string } = $props();
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, mode }} label="PDF files" multiple
  hint={mode === 'interleave' ? 'Two PDFs: the front pages, then the back pages.' : 'Two or more PDFs.'}
  empty={mode === 'interleave'
    ? 'Choose two PDFs scanned one side at a time: the fronts and the backs. Their pages are woven together as front 1, back 1, front 2, back 2…'
    : 'Choose two or more PDFs to join them into one, in the order you set. Files are combined in this tab and never uploaded.'} />
