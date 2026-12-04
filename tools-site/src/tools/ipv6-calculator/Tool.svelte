<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import { toDotted } from '../subnet-calculator/logic';
  import { parseIpv6Cidr, compress, expand, ipv6Type, ipv6Network, ptrName, isV4Mapped } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { addr: '2001:0db8:85a3:0000:0000:8a2e:0370:7334/64' });

  const parsed = $derived(parseIpv6Cidr(s.addr));
  const error = $derived('error' in parsed ? parsed.error : '');
  const r = $derived('error' in parsed ? null : { ...parsed, ...ipv6Network(parsed.ip, parsed.prefix) });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="IPv6 address" bind:value={s.addr} mono {error}
      hint="Any valid form, with an optional /prefix: fe80::1/64, ::ffff:192.0.2.1" />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Compressed (RFC 5952)" tone="primary" value={compress(r.ip)} sub="Type: {ipv6Type(r.ip)}" />
      <ResultCard size="sm" label="Expanded" value={expand(r.ip)} />
      {#if isV4Mapped(r.ip)}
        <div class="grid grid-cols-2 gap-3">
          <ResultCard size="sm" label="Embedded IPv4" value={toDotted(Number(r.ip & 0xffffffffn))} />
          <ResultCard size="sm" label="Hex form" value={compress(r.ip, false)} />
        </div>
      {/if}
      <div class="grid grid-cols-2 gap-3">
        <ResultCard size="sm" label="Network" value="{compress(r.network)}/{r.prefix}" />
        <ResultCard size="sm" label="Addresses" value={r.prefix >= 64 ? fmtInt(r.size) : `2^${128 - r.prefix}`}
          copy={r.size.toString()} sub={r.prefix < 64 ? `${fmtInt(r.size >> 64n)} × /64 subnets` : ''} />
        <ResultCard size="sm" label="First address" value={compress(r.network)} />
        <ResultCard size="sm" label="Last address" value={compress(r.last)} />
      </div>
      <ResultCard size="sm" label="Reverse DNS (PTR) name" value={ptrName(r.ip)} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
