<script lang="ts">
  // A long exact integer: scrollable, capped on screen, copied in full.
  import CopyButton from '../../components/CopyButton.svelte';
  import { fmtInt } from '../../lib/num';
  let { digits, title, max = 5000 }: { digits: string; title: string; max?: number } = $props();
  const id = $props.id();
  const len = $derived(digits.replace('-', '').length);
</script>

<section class="card p-4 sm:p-5" aria-labelledby={id}>
  <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
    <h2 {id} class="text-sm font-semibold">{title} <span class="font-normal text-fg-3">({fmtInt(len)} digits)</span></h2>
    <CopyButton text={digits} small label={len > max ? 'Copy all digits' : 'Copy'} />
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
  <div class="font-mono text-sm break-all max-h-60 overflow-auto bg-subtle rounded-md p-3" tabindex="0" role="region" aria-labelledby={id}>
    {digits.length > max ? `${digits.slice(0, max)}…` : digits}
  </div>
  {#if digits.length > max}<p class="hint mt-2">Showing the first {fmtInt(max)} digits. Copy gets all of them.</p>{/if}
</section>
