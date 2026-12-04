<script lang="ts">
  import FileDrop from '../../components/FileDrop.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt, parseNum } from '../../lib/num';
  import { iDownload, iTrash } from '../../lib/icons';
  import { TOKENS, renameAll, validate, type CaseMode, type Order, type RenameFile, type RenameOptions } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    pattern: '{name}-{n}.{ext}', start: '1', pad: '1', find: '', replace: '', regex: false, matchCase: false, caseMode: 'keep', order: 'given',
  });

  let files = $state<File[]>([]);
  let busy = $state(false);
  const opts = $derived<RenameOptions>({
    pattern: s.pattern, start: parseNum(s.start), pad: parseNum(s.pad), find: s.find, replace: s.replace,
    regex: s.regex, matchCase: s.matchCase, caseMode: s.caseMode as CaseMode, order: s.order as Order,
  });
  const error = $derived(validate(opts));
  const EXAMPLE: RenameFile[] = [
    { name: 'IMG_2041.JPG', size: 2_400_000, lastModified: Date.UTC(2024, 6, 14, 9, 30) },
    { name: 'Scan 7.pdf', size: 180_000, lastModified: Date.UTC(2024, 6, 15, 16, 5) },
  ];
  const list = $derived(files.length ? files : EXAMPLE);
  const renamed = $derived(error ? [] : renameAll(list, opts));
  const dups = $derived(renamed.filter((r) => r.duplicate).length);

  async function save() {
    busy = true;
    try { const { downloadFiles } = await import('../../lib/files'); await downloadFiles(files.map((f, i) => ({ name: renamed[i].to, data: f })), 'renamed-files.zip'); } finally { busy = false; }
  }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <FileDrop label="Files" multiple onfiles={(f) => (files = [...files, ...f])} hint="Each pick adds to the list." />
    <div class="grid gap-2">
      <TextField label="Pattern" bind:value={s.pattern} mono hint={'{name} original name, {ext} extension, {n} number, {date} and {time} modified, {size} bytes'} />
      <div class="flex flex-wrap gap-1.5" role="group" aria-label="Insert a token">
        {#each TOKENS as t (t)}
          <button type="button" class="chip font-mono hover:border-primary" onclick={() => (s.pattern += t)}>{t}</button>
        {/each}
      </div>
    </div>
    <div class="grid grid-cols-2 gap-4">
      <NumberInput label="Start at" bind:value={s.start} integer min={0} />
      <NumberInput label="Digits" bind:value={s.pad} integer min={1} max={10} hint="3 gives 001" />
    </div>
    <div class="grid grid-cols-2 gap-4">
      <TextField label="Find" bind:value={s.find} placeholder="IMG_" />
      <TextField label="Replace with" bind:value={s.replace} placeholder="Trip " />
    </div>
    <div class="flex flex-wrap gap-x-6">
      <Toggle label="Regular expression" bind:checked={s.regex} hint="Use $1 for groups" />
      <Toggle label="Match case" bind:checked={s.matchCase} />
    </div>
    <div class="grid grid-cols-2 gap-4">
      <Select label="Case" bind:value={s.caseMode} options={[{ value: 'keep', label: 'Keep' }, { value: 'lower', label: 'lowercase' }, { value: 'upper', label: 'UPPERCASE' }, { value: 'title', label: 'Title Case' }]} />
      <Select label="Number in order" bind:value={s.order} options={[{ value: 'given', label: 'As added' }, { value: 'name', label: 'Name' }, { value: 'date', label: 'Date modified' }, { value: 'size', label: 'Size' }]} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      {#if !files.length}
        <div class="card p-5 text-fg-2">Add files to rename copies of them; the originals stay as they are. Below is how the pattern works on two example names. Nothing is uploaded.</div>
      {:else}
        <ResultCard tone="primary" label="Renamed copies" value="{fmtInt(files.length)} {files.length === 1 ? 'file' : 'files'}" copy={null}
          sub={dups ? `${fmtInt(dups)} names clash; the ZIP numbers them (2), (3)…` : 'All new names are unique.'}>
          <div class="flex flex-wrap gap-2 mt-3">
            <button type="button" class="btn btn-primary" disabled={busy} onclick={save}>
              <span class="text-[18px] flex">{@html iDownload}</span>{files.length === 1 ? 'Download renamed file' : 'Download ZIP'}
            </button>
            <button type="button" class="btn btn-ghost" onclick={() => (files = [])}><span class="text-[18px] flex">{@html iTrash}</span>Clear</button>
          </div>
        </ResultCard>
      {/if}
      <div class="card overflow-hidden">
        <p class="px-4 py-2.5 border-b border-line text-sm font-semibold">{files.length ? 'New names' : 'Example'}</p>
        <ol class="max-h-[30rem] overflow-auto text-sm" aria-label="Old and new names">
          {#each renamed as r, i (i)}
            <li class="grid sm:grid-cols-2 gap-x-4 gap-y-0.5 px-4 py-2 border-t border-line first:border-t-0">
              <span class="text-fg-2 break-all">{r.from}</span>
              <span class="break-all font-medium {r.duplicate ? 'text-warn' : ''}"><span class="sr-only">becomes </span><span aria-hidden="true" class="text-fg-3">→ </span>{r.to}{#if r.duplicate}<span class="text-[13px] font-normal"> (clashes)</span>{/if}</span>
            </li>
          {/each}
        </ol>
      </div>
    {/if}
  </div>
</div>
