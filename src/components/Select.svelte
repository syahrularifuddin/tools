<script lang="ts">
  import Field from './Field.svelte';
  type Opt = { value: string; label: string } | string;
  let { label, value = $bindable(''), options, hint = '', class: cls = '', groups }: {
    label: string; value?: string; options?: Opt[]; hint?: string; class?: string;
    groups?: { label: string; options: Opt[] }[];
  } = $props();
  const norm = (o: Opt) => (typeof o === 'string' ? { value: o, label: o } : o);
</script>

<Field {label} {hint} class={cls}>
  {#snippet children({ id, describedby })}
    <select {id} class="input" bind:value aria-describedby={describedby}>
      {#if groups}
        {#each groups as g (g.label)}
          <optgroup label={g.label}>{#each g.options.map(norm) as o (o.value)}<option value={o.value}>{o.label}</option>{/each}</optgroup>
        {/each}
      {:else}
        {#each (options ?? []).map(norm) as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
      {/if}
    </select>
  {/snippet}
</Field>
