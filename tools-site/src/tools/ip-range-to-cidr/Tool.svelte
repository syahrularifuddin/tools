<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import { fmtCidr, toDotted } from '../subnet-calculator/logic';
  import { convertRange } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { start: '10.0.0.1', end: '10.0.0.10' });

  const r = $derived(convertRange(s.start, s.end));
  const list = $derived('cidrs' in r ? r.cidrs.map(fmtCidr) : []);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Start IP" bind:value={s.start} mono error={'error' in r && r.field === 'start' ? r.error : ''} />
    <TextField label="End IP" bind:value={s.end} mono error={'error' in r && r.field === 'end' ? r.error : ''} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if 'cidrs' in r}
      <ResultCard label="CIDR blocks" tone="primary" value="{list.length} {list.length === 1 ? 'block' : 'blocks'}" copy={list.join('\n')}
        sub="{fmtInt(r.addresses)} {r.addresses === 1 ? 'address' : 'addresses'} from {s.start.trim()} to {s.end.trim()}" />
      <div class="card overflow-hidden">
        <div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
          <h2 class="text-sm font-semibold">Smallest covering list</h2>
          <CopyButton text={list.join('\n')} label="Copy all" small />
        </div>
        <ul class="divide-y divide-line max-h-[28rem] overflow-auto">
          {#each r.cidrs as c, i (i)}
            <li class="flex items-center gap-3 px-4 py-2 min-h-11">
              <span class="font-mono text-sm font-medium flex-1 min-w-0 break-all">{list[i]}</span>
              <span class="text-[13px] text-fg-3 tabular text-right">{toDotted(c.ip)} – {toDotted(c.ip + 2 ** (32 - c.prefix) - 1)}</span>
            </li>
          {/each}
        </ul>
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{r.error}</div>
    {/if}
  </div>
</div>
