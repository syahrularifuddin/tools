<script lang="ts">
  import Shell from '../image-convert/Shell.svelte';
  let { focus = '' }: { slug: string; focus?: string } = $props();
</script>

<Shell label="Photo" hint="JPEG, PNG or WebP. HEIC, AVIF and GIF open but their metadata isn't read." load={() => import('./View.svelte')} view={{ focus }}
  empty={focus === 'privacy'
    ? 'Choose a photo to check what it reveals before you share it: the exact place it was taken (GPS), the date and time, and the phone or camera, sometimes with its serial number. The file is read in this tab only.'
    : 'Choose a photo to see what it says about itself: camera and lens, when it was taken, exposure settings and, often, exactly where. The file is read in this tab only.'} />
