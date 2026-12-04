<script lang="ts">
  // Tab list only; render the panel yourself: <div role="tabpanel" id="{id}-panel" aria-labelledby="{id}-{value}">.
  // Arrow keys move between tabs.
  type Opt = { value: string; label: string };
  let { value = $bindable(''), options, label, id }: { value?: string; options: Opt[]; label: string; id: string } = $props();
  function key(e: KeyboardEvent, i: number) {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = options[(i + d + options.length) % options.length];
    value = n.value;
    document.getElementById(`${id}-${n.value}`)?.focus();
  }
</script>

<div role="tablist" aria-label={label} class="flex gap-1 border-b border-line overflow-x-auto -mx-1 px-1">
  {#each options as o, i (o.value)}
    <button type="button" role="tab" id="{id}-{o.value}" aria-selected={value === o.value} aria-controls="{id}-panel" tabindex={value === o.value ? 0 : -1}
      class="relative h-11 px-3 text-sm font-medium whitespace-nowrap transition-colors
        {value === o.value ? 'text-fg after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-primary' : 'text-fg-2 hover:text-fg'}"
      onclick={() => (value = o.value)} onkeydown={(e) => key(e, i)}>{o.label}</button>
  {/each}
</div>
