<script lang="ts">
  // One node of the PDF object browser. Children are built only when the node is opened.
  import Self from './Tree.svelte';
  import type { TreeNode } from './inspect';
  let { node }: { node: TreeNode } = $props();
  let open = $state(false);
  const kids = $derived(open && node.kids ? node.kids() : []);
</script>

{#if node.kids}
  <details ontoggle={(e) => (open = e.currentTarget.open)}>
    <summary class="cursor-pointer rounded-md px-1.5 py-1 pointer-coarse:py-2.5 hover:bg-subtle [overflow-wrap:anywhere]">
      <span class="font-mono text-[13px] font-medium">{node.key}</span>
      <span class="text-[13px] text-fg-3"> · {node.type}</span>
      {#if node.preview}<span class="text-[13px] text-fg-2"> · {node.preview}</span>{/if}
    </summary>
    {#if open}
      <ul class="ml-3 border-l border-line pl-2">
        {#each kids as k (k.key)}<li><Self node={k} /></li>{/each}
      </ul>
    {/if}
  </details>
{:else}
  <div class="px-1.5 py-1 pl-5 [overflow-wrap:anywhere]">
    <span class="font-mono text-[13px] font-medium">{node.key}</span>
    <span class="text-[13px] text-fg-3"> · {node.type}</span>
    {#if node.preview}<span class="font-mono text-[13px] text-fg-2"> {node.preview}</span>{/if}
  </div>
{/if}
