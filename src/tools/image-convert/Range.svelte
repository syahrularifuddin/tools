<script lang="ts">
  // Labelled slider with its value shown, for quality/angle/strength options.
  import Field from '../../components/Field.svelte';
  let { label, value = $bindable(0), min = 0, max = 100, step = 1, suffix = '', hint = '' }: {
    label: string; value?: number; min?: number; max?: number; step?: number; suffix?: string; hint?: string;
  } = $props();
</script>

<Field {label} {hint}>
  {#snippet children({ id, describedby })}
    <div class="flex items-center gap-3">
      <input {id} type="range" {min} {max} {step} bind:value aria-describedby={describedby} aria-valuetext="{value}{suffix}" class="w-full accent-primary" />
      <span class="w-16 shrink-0 text-right text-sm font-medium tabular">{value}{suffix}</span>
    </div>
  {/snippet}
</Field>
