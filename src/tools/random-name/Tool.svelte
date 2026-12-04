<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iRefresh } from '../../lib/icons';
  import { makePeople, validate, toText, toCsvText, MAX_NAMES, type Gender, type Person } from './logic';

  let { slug }: { slug: string } = $props();

  const s = toolState(slug, { count: '10', gender: 'any', email: true, username: true });
  const count = $derived(parseNum(s.count));
  const error = $derived(validate(count));

  // Drawn once at render too, so the prerendered page already holds the table and nothing below
  // it moves when the browser's own draw (onMount, after linked/remembered inputs) replaces it.
  let people = $state<Person[]>(error ? [] : makePeople(count, s.gender as Gender));
  function run() { if (!error) people = makePeople(count, s.gender as Gender); }
  onMount(run);

  const columns = $derived([
    { key: 'name', label: 'Name' },
    ...(s.email ? [{ key: 'email', label: 'Email' }] : []),
    ...(s.username ? [{ key: 'username', label: 'Username' }] : []),
  ]);
  const rows = $derived(people.map((p) => ({ name: `${p.first} ${p.last}`, email: p.email, username: p.username })));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <NumberInput label="How many names" bind:value={s.count} integer min={1} max={MAX_NAMES} />
    <Segmented label="First names" bind:value={s.gender} options={[
      { value: 'any', label: 'Any' }, { value: 'female', label: 'Female' }, { value: 'male', label: 'Male' },
    ]} />
    <div class="grid">
      <Toggle label="Include email" bind:checked={s.email} hint="Always @example.com" />
      <Toggle label="Include username" bind:checked={s.username} />
    </div>
    <button type="button" class="btn btn-primary" onclick={run} disabled={!!error}>
      <span class="text-[18px] flex">{@html iRefresh}</span><span>Generate</span>
    </button>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {/if}
    {#if people.length}
      <div class="flex flex-wrap items-center gap-2">
        <p class="text-sm font-semibold mr-auto" aria-live="polite">{people.length} {people.length === 1 ? 'name' : 'names'}</p>
        <CopyButton text={toText(people, s.email, s.username)} small label="Copy as text" />
        <CopyButton text={toCsvText(people, s.email, s.username)} small label="Copy CSV" />
      </div>
      <DataTable caption="Made-up people" filename="random-names.csv" {columns} {rows} />
    {:else}
      <div class="card p-5 text-fg-2">Press Generate to make names.</div>
    {/if}
  </div>
</div>
