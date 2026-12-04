<script lang="ts">
  import { copyText, toast } from '../lib/clipboard';
  import { iCopy, iCheck } from '../lib/icons';
  let { text, label = 'Copy', small = false, iconOnly = false }: { text: string; label?: string; small?: boolean; iconOnly?: boolean } = $props();
  let done = $state(false);
  async function copy() {
    const ok = await copyText(text);
    done = ok;
    toast(ok ? 'Copied' : 'Copy failed');
    setTimeout(() => (done = false), 1500);
  }
</script>

<button type="button" class="btn btn-ghost {small || iconOnly ? 'btn-sm' : ''} {iconOnly ? 'w-9 pointer-coarse:w-11 px-0 shrink-0' : ''}" onclick={copy} disabled={!text}
  aria-label={iconOnly ? label : undefined} title={iconOnly ? label : undefined}>
  <span class="text-[15px] flex">{@html done ? iCheck : iCopy}</span>{#if !iconOnly}<span>{done ? 'Copied' : label}</span>{/if}
</button>
