<script lang="ts">
  let { label, checked = $bindable(false), hint = '' }: { label: string; checked?: boolean; hint?: string } = $props();
</script>

<label class="inline-flex items-start gap-3 cursor-pointer min-h-11 py-2.5 select-none">
  <input type="checkbox" role="switch" bind:checked class="peer sr-only" />
  <span aria-hidden="true" class="relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-line-strong transition-colors peer-checked:bg-primary
    peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary
    after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4"></span>
  <span class="text-sm">{label}{#if hint}<span class="block text-[13px] text-fg-3">{hint}</span>{/if}</span>
</label>
