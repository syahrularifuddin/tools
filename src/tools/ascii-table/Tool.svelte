<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import DataTable from '../../components/DataTable.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { search } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { q: '' });

  const found = $derived(search(s.q));
  const columns = [
    { key: 'dec', label: 'Dec', align: 'right' as const },
    { key: 'hex', label: 'Hex', align: 'right' as const },
    { key: 'oct', label: 'Oct', align: 'right' as const },
    { key: 'bin', label: 'Binary', align: 'right' as const },
    { key: 'char', label: 'Char' },
    { key: 'name', label: 'Description' },
  ];
</script>

<div class="grid gap-4">
  <div class="card p-5">
    <TextField label="Search" bind:value={s.q} placeholder="65, 0x41, A, tab, bracket…" hint="Decimal, hex (41 or 0x41), the character itself, or words from the description." />
  </div>
  <p class="text-sm text-fg-2" role="status">{found.length === 128 ? 'All 128 ASCII characters' : `${found.length} of 128 characters match`}</p>
  {#if found.length}
    <DataTable caption="ASCII characters 0–127" {columns} rows={found} filename="ascii-table.csv" maxHeight="36rem" />
  {:else}
    <div class="card p-5 text-fg-2">Nothing matches “{s.q}”. Try a number from 0 to 127 or a word such as “letter”.</div>
  {/if}
</div>
