<script lang="ts">
  // Single choice as a pill group (radio buttons underneath, so arrow keys work).
  type Opt = { value: string; label: string } | string;
  let { label, value = $bindable(''), options, hideLabel = false, class: cls = '' }: {
    label: string; value?: string; options: Opt[]; hideLabel?: boolean; class?: string;
  } = $props();
  const name = $props.id();
  const norm = (o: Opt) => (typeof o === 'string' ? { value: o, label: o } : o);
</script>

<fieldset class={cls}>
  <legend class={hideLabel ? 'sr-only' : 'label'}>{label}</legend>
  <div class="inline-flex flex-wrap gap-1 p-1 rounded-full bg-subtle border border-line max-w-full">
    {#each options.map(norm) as o (o.value)}
      <label class="seg relative">
        <input type="radio" {name} value={o.value} bind:group={value} class="peer sr-only" />
        <span class="flex items-center h-9 px-3.5 rounded-full text-[13px] font-medium text-fg-2 cursor-pointer select-none transition-colors
          hover:text-fg peer-checked:bg-surface peer-checked:text-fg peer-checked:shadow-card peer-focus-visible:outline-2 peer-focus-visible:outline-primary">{o.label}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  @media (pointer: coarse) { .seg span { height: 2.75rem; } }
</style>
