<script lang="ts">
  // Single choice as a pill group (radio buttons underneath, so arrow keys work).
  type Opt = { value: string; label: string } | string;
  let { label, value = $bindable(''), options, hideLabel = false, class: cls = '' }: {
    label: string; value?: string; options: Opt[]; hideLabel?: boolean; class?: string;
  } = $props();
  const name = $props.id();
  const norm = (o: Opt) => (typeof o === 'string' ? { value: o, label: o } : o);
  // Options stay on one row and scroll sideways when they don't fit; keep the chosen one in view.
  const reveal = (e: Event) => (e.target as HTMLElement).parentElement?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
</script>

<fieldset class="min-w-0 {cls}">
  <legend class={hideLabel ? 'sr-only' : 'label'}>{label}</legend>
  <div class="inline-flex max-w-full rounded-3xl bg-subtle border border-line overflow-hidden">
    <div class="flex min-w-0 gap-1 p-1 overflow-x-auto scroll-fade no-scrollbar" onchange={reveal}>
      {#each options.map(norm) as o (o.value)}
        <label class="seg relative shrink-0">
          <input type="radio" {name} value={o.value} bind:group={value} class="peer sr-only" />
          <span class="flex items-center h-9 px-3.5 rounded-full text-[13px] font-medium text-fg-2 cursor-pointer select-none transition-colors
            hover:text-fg peer-checked:bg-surface peer-checked:text-fg peer-checked:shadow-card peer-focus-visible:outline-2 peer-focus-visible:outline-primary">{o.label}</span>
        </label>
      {/each}
    </div>
  </div>
</fieldset>
