<script lang="ts">
  // Loads the editor with the first file; see ../pdf-viewer/LazyPdf.svelte. Presets pass `mode`.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug, mode = 'editor' }: { slug: string; mode?: string } = $props();
  const EMPTY: Record<string, string> = {
    editor: 'Choose a PDF to add text, images, shapes and whiteout, fill its form fields, and rotate, reorder, add or delete pages.',
    annotate: 'Choose a PDF to highlight, underline or strike through text, draw freehand and add sticky notes.',
    sign: 'Choose a PDF, then draw, type or upload your signature and place it on the page.',
    studio: 'Choose a PDF to work on it in one place: edit, annotate, sign, fill forms, organise pages and add a watermark.',
  };
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, mode }} empty={`${EMPTY[mode] ?? EMPTY.editor} Everything happens in this tab; the file is never uploaded.`} />
