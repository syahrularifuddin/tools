<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug, mode = 'edit' }: { slug: string; mode?: string } = $props();
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, mode }}
  empty={mode === 'strip'
    ? 'Choose a PDF to see the hidden details it carries (title, author, software, dates, XMP) and save a copy without them.'
    : 'Choose a PDF to see and edit its title, author, subject, keywords and dates, plus its version, page count and page size.'} />
