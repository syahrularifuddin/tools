<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  let { slug: _slug }: { slug: string } = $props();
</script>

<Shell label="Images" multiple hint="Sizes are read from the file header, so even huge images are instant." load={() => import('./View.svelte')}
  empty="Choose one or more images to see their width and height in pixels, aspect ratio, megapixels and print size." />
