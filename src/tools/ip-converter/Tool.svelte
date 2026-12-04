<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { detect, formats } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { ip: '192.168.1.1' });

  const d = $derived(detect(s.ip));
  const f = $derived('error' in d ? null : formats(d.n));
  const rows = $derived(f ? [
    ['Decimal integer', f.decimal], ['Hexadecimal', f.hex], ['Dotted hex', f.dottedHex], ['Binary', f.binary],
    ['Octal', f.octal], ['IPv4-mapped IPv6', f.mapped], ['IPv4-mapped IPv6 (hex)', f.mappedHex], ['Reverse DNS name', f.ptr],
  ] : []);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="IP address" bind:value={s.ip} mono error={'error' in d ? d.error : ''}
      hint="Dotted, decimal, 0x hex, 0b binary or ::ffff: IPv6" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if f && !('error' in d)}
      <ResultCard label="Dotted decimal" tone="primary" value={f.dotted} sub="Read as: {d.format}" />
      <ul class="card divide-y divide-line">
        {#each rows as [label, value] (label)}
          <li class="flex items-center gap-3 px-4 py-2 min-h-12">
            <div class="flex-1 min-w-0">
              <p class="text-[13px] text-fg-2">{label}</p>
              <p class="font-mono text-sm font-medium break-all">{value}</p>
            </div>
            <CopyButton text={value} iconOnly label="Copy {label}" />
          </li>
        {/each}
      </ul>
    {:else if 'error' in d}
      <div class="card p-5 text-fg-2" role="status">{d.error}</div>
    {/if}
  </div>
</div>
