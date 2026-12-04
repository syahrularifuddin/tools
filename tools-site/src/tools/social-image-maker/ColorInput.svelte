<script lang="ts">
  // Native colour picker with a visible label (lighter than color-tools/ColorField, which bundles the colour parser).
  let { label, value = $bindable('#000000') }: { label: string; value?: string } = $props();
</script>

<label class="block min-w-0">
  <span class="label">{label}</span>
  <span class="flex items-center gap-2 h-11 rounded-sm border border-line-strong bg-surface px-1.5">
    <input type="color" bind:value class="h-8 w-10 shrink-0 cursor-pointer rounded-xs bg-transparent" />
    <span class="font-mono text-sm text-fg-2 truncate" aria-hidden="true">{value}</span>
  </span>
</label>
