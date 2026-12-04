<script lang="ts">
  // "Open file" button for text tools: reads the file in memory (nothing is uploaded).
  import { fmtSize } from './CodeOutput.svelte';
  import { iUpload } from '../../lib/icons';
  let { onload, accept = '', label = 'Open file', max = 20_000_000 }: {
    onload: (text: string, name: string) => void; accept?: string; label?: string; max?: number;
  } = $props();
  let msg = $state('');

  async function pick(e: Event & { currentTarget: HTMLInputElement }) {
    const f = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!f) return;
    if (f.size > max) { msg = `${f.name} is ${fmtSize(f.size)}; files up to ${fmtSize(max)} can be opened here.`; return; }
    msg = '';
    try { onload((await f.text()).replace(/^\uFEFF/, ''), f.name); } catch { msg = `Could not read ${f.name}.`; }
  }
</script>

<label class="btn btn-ghost btn-sm cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary">
  <span class="text-[15px] flex" aria-hidden="true">{@html iUpload}</span>{label}
  <input type="file" {accept} class="sr-only" onchange={pick} />
</label>
{#if msg}<p class="hint-error basis-full" role="status">{msg}</p>{/if}
