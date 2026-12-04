<script lang="ts">
  // Monospace textarea with Open file / Clear and a size line. Shared by the B4 formatter tools.
  import Field from '../../components/Field.svelte';
  import OpenFile from './OpenFile.svelte';
  import { fmtInt } from '../../lib/num';
  let { label, value = $bindable(''), rows = 14, accept = '', hint = '', error = '', placeholder = '', onfile }: {
    label: string; value?: string; rows?: number; accept?: string; hint?: string; error?: string; placeholder?: string;
    onfile?: (name: string) => void;
  } = $props();

  const lines = $derived.by(() => {
    if (!value) return 0;
    let n = 1;
    for (let i = value.indexOf('\n'); i !== -1; i = value.indexOf('\n', i + 1)) n++;
    return n;
  });
</script>

<Field {label} {hint} {error}>
  {#snippet children({ id, describedby, invalid })}
    <textarea {id} class="input font-mono text-[13px] leading-relaxed" {rows} {placeholder} bind:value wrap="off"
      aria-invalid={invalid} aria-describedby={describedby} spellcheck="false" autocomplete="off"></textarea>
  {/snippet}
</Field>
<div class="flex flex-wrap items-center gap-2 -mt-2">
  {#if accept}<OpenFile {accept} onload={(t, name) => { value = t; onfile?.(name); }} />{/if}
  <button type="button" class="btn btn-ghost btn-sm" onclick={() => (value = '')} disabled={!value}>Clear</button>
  <span class="ml-auto text-xs text-fg-3 tabular">{fmtInt(lines)} {lines === 1 ? 'line' : 'lines'} · {fmtInt(value.length)} chars</span>
</div>
