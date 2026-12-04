<script lang="ts">
  // "Choose a folder" button (webkitdirectory). Shared by the B16 folder tools; FileDrop with `multiple`
  // stays next to it as the fallback for browsers that can't pick folders (and for the e2e test).
  let { onfiles, label = 'Choose a folder' }: { onfiles: (files: File[]) => void; label?: string } = $props();
  let input: HTMLInputElement;
  let supported = $state(true);
  $effect(() => {
    supported = 'webkitdirectory' in input;
    input.webkitdirectory = true;
  });
</script>

<label class="btn btn-secondary btn-sm w-fit cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary" class:hidden={!supported}>
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>
  <span>{label}</span>
  <input bind:this={input} type="file" multiple class="sr-only"
    onchange={(e) => { const f = [...(e.currentTarget.files ?? [])]; if (f.length) onfiles(f); e.currentTarget.value = ''; }} />
</label>
