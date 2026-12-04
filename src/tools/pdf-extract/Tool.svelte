<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug, op = 'extract' }: { slug: string; op?: string } = $props();
  const EMPTY: Record<string, string> = {
    extract: 'Choose a PDF, then type the pages you want (e.g. 1-3, 5) to save them as a new PDF.',
    delete: 'Choose a PDF, then type the pages to delete (e.g. 2, 4-6) and save the rest as a new PDF.',
    reorder: 'Choose a PDF, then type the new page order (e.g. 3, 1, 2). Pages you leave out can go at the end.',
    rotate: 'Choose a PDF, then pick the pages and the angle: 90° right, 180° or 90° left.',
    duplicate: 'Choose a PDF, then pick the pages to copy and how many copies, right after each page or at the end.',
    reverse: 'Choose a PDF to put its pages in reverse order, last page first.',
    'odd-even': 'Choose a PDF to keep only its odd pages (1, 3, 5…) or only its even pages (2, 4, 6…).',
    'delete-blank': 'Choose a PDF. Blank pages are found by drawing each page here; check the list, then remove them.',
    split: 'Choose a PDF to split it into single pages, every N pages or ranges you type. Several files download as a ZIP.',
  };
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, op }} empty={EMPTY[op] ?? EMPTY.extract} />
