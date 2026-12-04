<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import { parseCidr, subnet, toDotted, toBinary, ipClass, ipType } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { cidr: '192.168.1.10/24' });

  const parsed = $derived(parseCidr(s.cidr));
  const error = $derived('error' in parsed ? parsed.error : '');
  const r = $derived('error' in parsed ? null : subnet(parsed.ip, parsed.prefix));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="IP address / CIDR" bind:value={s.cidr} mono {error}
      hint="192.168.1.10/24, or an address and mask: 10.0.0.5 255.255.0.0" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Network" tone="primary" value="{toDotted(r.network)}/{r.prefix}"
        sub="Usable hosts {toDotted(r.first)} – {toDotted(r.last)}" />
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Broadcast" value={toDotted(r.broadcast)} />
        <ResultCard size="sm" label="Usable hosts" value={fmtInt(r.usable)} copy={String(r.usable)} />
        <ResultCard size="sm" label="Subnet mask" value={toDotted(r.mask)} />
        <ResultCard size="sm" label="Wildcard mask" value={toDotted(r.wildcard)} />
        <ResultCard size="sm" label="First host" value={toDotted(r.first)} />
        <ResultCard size="sm" label="Last host" value={toDotted(r.last)} />
        <ResultCard size="sm" label="Total addresses" value={fmtInt(r.total)} copy={String(r.total)} />
        <ResultCard size="sm" label="Class" value={ipClass(r.ip)} copy={null} />
      </div>
      <ResultCard size="sm" label="Address type" value={ipType(r.ip)} copy={null} />
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users must be able to scroll it) -->
      <div class="card p-4 overflow-x-auto" tabindex="0" role="region" aria-label="In binary">
        <p class="text-sm font-semibold mb-2">In binary</p>
        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-[13px] whitespace-nowrap">
          <dt class="text-fg-2">Address</dt><dd>{toBinary(r.ip)}</dd>
          <dt class="text-fg-2">Mask</dt><dd>{toBinary(r.mask)}</dd>
          <dt class="text-fg-2">Network</dt><dd>{toBinary(r.network)}</dd>
          <dt class="text-fg-2">Broadcast</dt><dd>{toBinary(r.broadcast)}</dd>
        </dl>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
