<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmtInt } from '../../lib/num';
  import { parseCidr, toDotted } from '../subnet-calculator/logic';
  import { prefixForCount, splitCidr, validateSplit } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { cidr: '192.168.0.0/24', by: 'count', count: '4', prefix: '26' });
  const LIMIT = 1024;

  const parsed = $derived(parseCidr(s.cidr));
  const cidrError = $derived('error' in parsed ? parsed.error : '');
  const newPrefix = $derived.by(() => {
    if ('error' in parsed) return NaN;
    if (s.by === 'prefix') return parseNum(s.prefix);
    const n = parseNum(s.count);
    return Number.isInteger(n) && n >= 1 ? prefixForCount(parsed.prefix, n) : NaN;
  });
  const error = $derived.by(() => {
    if ('error' in parsed) return cidrError;
    if (Number.isNaN(newPrefix)) return s.by === 'count' ? 'Enter how many subnets you need (a whole number, 1 or more).' : 'Enter the new prefix length.';
    return validateSplit(parsed.prefix, newPrefix) ?? '';
  });
  const r = $derived(error || 'error' in parsed ? null : splitCidr(parsed.ip, parsed.prefix, newPrefix, LIMIT));
  const rows = $derived(r ? r.rows.map((x) => ({
    cidr: `${toDotted(x.network)}/${x.prefix}`,
    range: `${toDotted(x.first)} – ${toDotted(x.last)}`,
    broadcast: toDotted(x.broadcast),
    hosts: fmtInt(x.usable),
  })) : []);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Network (CIDR)" bind:value={s.cidr} mono error={cidrError} hint="e.g. 10.0.0.0/16" />
    <Segmented label="Split by" bind:value={s.by} options={[{ value: 'count', label: 'Subnet count' }, { value: 'prefix', label: 'New prefix' }]} />
    {#if s.by === 'count'}
      <NumberInput label="Number of subnets" bind:value={s.count} integer min={1} hint="Rounded up to a power of two" />
    {:else}
      <NumberInput label="New prefix length" bind:value={s.prefix} integer min={0} max={32} prefix="/" />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if r}
      <ResultCard label="Subnets" tone="primary" value="{fmtInt(r.count)} × /{newPrefix}" copy={rows.map((x) => x.cidr).join('\n')}
        sub="{fmtInt(r.rows[0].usable)} usable {r.rows[0].usable === 1 ? 'host' : 'hosts'} each · {fmtInt(r.rows[0].total)} addresses per block" />
      <DataTable caption={r.count > LIMIT ? `First ${fmtInt(LIMIT)} of ${fmtInt(r.count)} subnets` : 'Subnets'} filename="subnets.csv"
        columns={[{ key: 'cidr', label: 'Subnet' }, { key: 'range', label: 'Usable range' }, { key: 'broadcast', label: 'Broadcast' }, { key: 'hosts', label: 'Hosts', align: 'right' }]}
        {rows} csvRows={r.rows.map((x, i) => ({ ...rows[i], hosts: x.usable }))} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
  </div>
</div>
