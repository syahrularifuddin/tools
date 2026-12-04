<script lang="ts">
  // Loads the tool with the first file; see ../pdf-viewer/LazyPdf.svelte.
  import LazyPdf from '../pdf-viewer/LazyPdf.svelte';
  let { slug, mode = 'protect' }: { slug: string; mode?: string } = $props();
  const EMPTY: Record<string, string> = {
    protect: 'Choose a PDF to lock it with a password (AES-256). The password never leaves this tab.',
    unlock: 'Choose a password-protected PDF. Enter its password once and save a copy that opens without one.',
    'change-password': 'Choose a password-protected PDF. Open it with the current password, then set a new one.',
    restrict: 'Choose a PDF to limit printing, copying or editing. It still opens without a password.',
  };
</script>

<LazyPdf load={() => import('./View.svelte')} props={{ slug, mode }} empty={EMPTY[mode] ?? EMPTY.protect} />
