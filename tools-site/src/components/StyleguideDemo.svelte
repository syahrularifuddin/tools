<script lang="ts">
  import NumberInput from './NumberInput.svelte';
  import TextField from './TextField.svelte';
  import Select from './Select.svelte';
  import Segmented from './Segmented.svelte';
  import Toggle from './Toggle.svelte';
  import ResultCard from './ResultCard.svelte';
  import Tabs from './Tabs.svelte';
  import DataTable from './DataTable.svelte';
  import Chart from './Chart.svelte';
  import { fmt, parseNum } from '../lib/num';
  const sample = 'Line one\nLine two';
  let a = $state('1234.5'), bad = $state('12abc'), t = $state('Hello'), sel = $state('b'), seg = $state('m'), on = $state(true), tab = $state('one');
</script>

<div class="grid gap-6">
  <div class="grid gap-4 sm:grid-cols-2">
    <NumberInput label="NumberInput" bind:value={a} suffix="kg" hint="Locale-aware: parsed {fmt(parseNum(a))}" />
    <NumberInput label="NumberInput with error" bind:value={bad} />
    <NumberInput label="With prefix" value="100" prefix="Rp" />
    <TextField label="TextField" bind:value={t} />
    <Select label="Select" bind:value={sel} options={[{ value: 'a', label: 'Option A' }, { value: 'b', label: 'Option B' }]} />
    <TextField label="Textarea" rows={3} value={sample} />
  </div>
  <Segmented label="Segmented" bind:value={seg} options={[{ value: 's', label: 'Small' }, { value: 'm', label: 'Medium' }, { value: 'l', label: 'Large' }]} />
  <Toggle label="Toggle" bind:checked={on} hint="With a hint line" />
  <div class="grid gap-3 sm:grid-cols-3">
    <ResultCard label="Primary result" value="Rp 12.345.678" tone="primary" sub="Sub text under the value" />
    <ResultCard label="Medium" value="42.5 %" size="md" />
    <ResultCard label="Small" value="3 days" size="sm" />
  </div>
  <div>
    <Tabs id="demo-tabs" label="Example tabs" bind:value={tab} options={[{ value: 'one', label: 'First' }, { value: 'two', label: 'Second' }, { value: 'three', label: 'Third' }]} />
    <p class="pt-3 text-sm text-fg-2" role="tabpanel" id="demo-tabs-panel" aria-labelledby="demo-tabs-{tab}">Panel: {tab}</p>
  </div>
  <Chart label="Example chart" stacked xLabels={['0', '1', '2', '3', '4', '5']}
    series={[{ label: 'Principal', values: [10, 12, 14, 16, 18, 20] }, { label: 'Interest', values: [0, 1, 2.2, 3.6, 5.2, 7] }]} />
  <DataTable caption="DataTable" filename="example.csv" columns={[{ key: 'y', label: 'Year' }, { key: 'v', label: 'Value', align: 'right' }]}
    rows={[{ y: 1, v: '1,000' }, { y: 2, v: '2,100' }, { y: 3, v: '3,310' }]} />
</div>
