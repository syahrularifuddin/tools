<script lang="ts">
  // One row of the JSON tree. Children render only when expanded, 200 at a time, so big files stay fast.
  import { untrack } from 'svelte';
  import Self from './TreeNode.svelte';
  import { fmtInt } from '../../lib/num';
  import type { Json } from './logic';
  let { name, value, depth = 0 }: { name: string; value: Json; depth?: number } = $props();

  // Kept free of logic.ts so this component stays tiny in the up-front bundle.
  const isObj = (v: Json): v is Map<string, Json> => v instanceof Map;
  const kind = $derived(value === null ? 'null' : Array.isArray(value) ? 'array' : isObj(value) ? 'object' : typeof value === 'string' ? 'string' : typeof value === 'boolean' ? 'boolean' : 'number');
  const count = $derived(isObj(value) ? value.size : Array.isArray(value) ? value.length : 0);
  let open = $state(untrack(() => depth) < 2);
  let limit = $state(200);
  const shown = $derived.by((): [string, Json][] => {
    if (!open) return [];
    if (isObj(value)) return [...value].slice(0, limit);
    return Array.isArray(value) ? value.slice(0, limit).map((v, i) => [String(i), v]) : [];
  });
  const leafClass: Record<string, string> = { string: 'text-success', number: 'text-primary', boolean: 'text-warn', null: 'text-fg-3' };
</script>

{#if kind === 'object' || kind === 'array'}
  <li>
    <button type="button" class="inline-flex items-baseline pointer-coarse:items-center pointer-coarse:min-h-10 gap-1.5 rounded-xs px-1 -mx-1 text-left hover:bg-subtle max-w-full" aria-expanded={open} onclick={() => (open = !open)}>
      <span class="inline-block w-2.5 text-fg-3 transition-transform {open ? 'rotate-90' : ''}" aria-hidden="true">›</span>
      <span class="font-medium [overflow-wrap:anywhere]">{name}</span>
      <span class="text-fg-3 whitespace-nowrap">{kind === 'object' ? `{ ${count} ${count === 1 ? 'key' : 'keys'} }` : `[ ${count} ${count === 1 ? 'item' : 'items'} ]`}</span>
    </button>
    {#if open && count}
      <ul class="ml-1 pl-3 border-l border-line">
        {#each shown as [k, v] (k)}<Self name={k} value={v} depth={depth + 1} />{/each}
        {#if count > limit}
          <li><button type="button" class="btn btn-ghost btn-sm my-1" onclick={() => (limit += 1000)}>Show more ({fmtInt(count - limit)} left)</button></li>
        {/if}
      </ul>
    {/if}
  </li>
{:else}
  <li class="pl-4 [overflow-wrap:anywhere]"><span class="font-medium">{name}</span><span class="text-fg-3">:&nbsp;</span><span class={leafClass[kind]}>{typeof value === 'string' ? JSON.stringify(value) : String(value)}</span></li>
{/if}
