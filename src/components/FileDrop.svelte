<script lang="ts">
  // File picker + drop zone. Files are handed to `onfiles` in memory; nothing is uploaded.
  // The input is the accessible control (its label is `label`), so tests and screen readers find it by name.
  import { iUpload } from '../lib/icons';
  let {
    label, onfiles, accept = '', multiple = false, hint = '', class: cls = '', compact = false,
  }: {
    label: string; onfiles: (files: File[]) => void; accept?: string; multiple?: boolean;
    hint?: string; class?: string; compact?: boolean;
  } = $props();
  const id = $props.id();
  let over = $state(false);
  let input: HTMLInputElement;

  function take(list: FileList | null | undefined) {
    const files = [...(list ?? [])];
    if (files.length) onfiles(multiple ? files : files.slice(0, 1));
  }
</script>

<div class={cls}>
  <label for={id} class="label">{label}</label>
  <!-- Clicking anywhere in the zone opens the picker; keyboard users focus the (visually hidden) input itself. -->
  <div
    role="presentation"
    class="relative flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed text-center transition-colors cursor-pointer
      has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary
      {compact ? 'p-4' : 'p-6 sm:p-8'} {over ? 'border-primary bg-primary-soft' : 'border-line-strong bg-subtle hover:border-primary/60'}"
    ondragenter={(e) => { e.preventDefault(); over = true; }}
    ondragover={(e) => { e.preventDefault(); over = true; }}
    ondragleave={() => (over = false)}
    ondrop={(e) => { e.preventDefault(); over = false; take(e.dataTransfer?.files); }}
    onclick={(e) => { if (e.target !== input) input.click(); }}
  >
    <span class="text-[22px] text-fg-3 flex" aria-hidden="true">{@html iUpload}</span>
    <span class="text-sm font-medium">{multiple ? 'Choose files' : 'Choose a file'} <span class="font-normal text-fg-2">or drop {multiple ? 'them' : 'it'} here</span></span>
    {#if hint}<span class="text-xs text-fg-3">{hint}</span>{/if}
    <span class="text-xs text-fg-3">Opened in this tab only. Nothing is uploaded.</span>
    <input bind:this={input} {id} type="file" {accept} {multiple} class="sr-only"
      onchange={(e) => { take(e.currentTarget.files); e.currentTarget.value = ''; }} />
  </div>
</div>
