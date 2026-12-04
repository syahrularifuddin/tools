<script lang="ts">
  // Searchable time-zone field: a text input with a native <datalist> of every IANA zone.
  // The list (with current offsets) is built on first focus to keep the HTML small.
  import Field from '../../components/Field.svelte';
  import { zones, isZone, offsetMs, utcLabel, cityName } from '../date-difference/dates';

  let { label, value = $bindable(''), hint = '' }: { label: string; value?: string; hint?: string } = $props();
  const listId = $props.id();
  let open = $state(false);
  const options = $derived.by(() => {
    if (!open) return [];
    const now = Date.now();
    return zones().map((z) => ({ z, label: `${cityName(z)} · ${utcLabel(offsetMs(z, now))}` }));
  });
  const error = $derived(value.trim() && !isZone(value) ? 'Unknown time zone. Pick one from the list, e.g. Europe/London.' : '');
</script>

<Field {label} hint={hint || 'Type a city or region to search'} {error}>
  {#snippet children({ id, describedby, invalid })}
    <input {id} class="input" type="text" list="{listId}-zones" bind:value onfocus={() => (open = true)}
      aria-invalid={invalid} aria-describedby={describedby} autocomplete="off" spellcheck="false" />
    {#if open}
      <datalist id="{listId}-zones">
        {#each options as o (o.z)}<option value={o.z}>{o.label}</option>{/each}
      </datalist>
    {/if}
  {/snippet}
</Field>
