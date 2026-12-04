<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  let { slug: _slug }: { slug: string } = $props();
</script>

<Shell label="Images" multiple hint="Open a whole folder's worth; step through with the arrow keys." load={() => import('./View.svelte')}
  empty="Choose images to view them here: zoom with the mouse wheel or + and −, drag to pan, ← and → for the previous and next image. Nothing is uploaded." />
