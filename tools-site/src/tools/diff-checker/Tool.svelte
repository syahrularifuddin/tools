<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import FileDrop from '../../components/FileDrop.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { latestWorker } from '../../lib/worker';
  import { readText } from '../../lib/files';
  import { fmtInt } from '../../lib/num';
  import { iSwap } from '../../lib/icons';
  import { validate, lineRows, lineList, diffText, countText, type Gran, type Opts, type Result } from './logic';

  // Presets: text-diff sets gran 'words'; markdown-diff sets kind 'markdown'.
  let { slug, gran = 'lines', kind = 'text' }: { slug: string; gran?: Gran; kind?: 'text' | 'markdown' } = $props();
  const md = kind === 'markdown';
  const SAMPLES = {
    text: [
      'Halo Tools runs in your browser.\nNothing you type is uploaded.\nIt works offline after the first visit.\nThere are ninety tools.',
      'Halo Tools runs entirely in your browser.\nNothing you type is uploaded.\nIt works offline after your first visit.\nThere are over a hundred tools.\nNew tools arrive every month.',
    ],
    markdown: [
      '# Release notes\n\n## Added\n\n- Diff checker\n- Markdown editor\n\n## Fixed\n\n- Copy button on Safari\n',
      '# Release notes\n\n## Added\n\n- Diff checker with a side-by-side view\n- Markdown editor\n- Markdown diff\n\n## Fixed\n\n- Copy button on Safari\n- Dark theme contrast\n',
    ],
  };
  const s = toolState(slug, { a: SAMPLES[kind][0], b: SAMPLES[kind][1], gran: gran as string, view: 'split', ignoreCase: false, ignoreWs: false });

  const names = md ? { a: 'Original Markdown', b: 'Changed Markdown', fa: 'Original .md file', fb: 'Changed .md file' }
    : { a: 'Original text', b: 'Changed text', fa: 'Original file', fb: 'Changed file' };
  const accept = md ? '.md,.markdown,.txt,text/markdown,text/plain' : '.txt,.md,.csv,.json,.html,.xml,.yaml,.yml,.css,.js,.ts,.log,text/*';

  type Req = { a: string; b: string; o: Opts };
  const run = latestWorker<Req, { r: Result | null }>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
  const error = $derived(validate(s.a, s.b));
  let res = $state<{ req: Req; r: Result | null } | null>(null);
  let slow = $state(false);
  let fileError = $state('');

  $effect(() => {
    if (error) return;
    const req: Req = { a: s.a, b: s.b, o: { gran: s.gran as Gran, ignoreCase: s.ignoreCase, ignoreWs: s.ignoreWs } };
    const t = setTimeout(() => (slow = true), 150);
    run(req).then((out) => { res = { req, r: out.r }; slow = false; })
      .catch((e: Error) => { if (e.message !== 'superseded') { slow = false; res = { req, r: null }; } })
      .finally(() => clearTimeout(t));
    return () => clearTimeout(t);
  });

  const g = $derived((res?.req.o.gran ?? s.gran) as Gran);
  const r = $derived(error ? null : res?.r ?? null);
  const rows = $derived(r && g === 'lines' ? lineRows(r.ops) : []);
  const list = $derived(r && g === 'lines' ? lineList(r.ops) : []);
  const copyText = $derived(r ? diffText(r.ops, g) : '');

  async function open(side: 'a' | 'b', files: File[]) {
    fileError = '';
    const f = files[0];
    if (f.size > 5_000_000) { fileError = `${f.name} is larger than 5 MB.`; return; }
    try { s[side] = await readText(f); } catch { fileError = `${f.name} could not be read as text.`; }
  }
  function swap() { [s.a, s.b] = [s.b, s.a]; }

  const cellCls = { eq: '', del: 'bg-danger-soft', add: 'bg-success-soft' };
  const sr = { eq: '', del: 'Removed: ', add: 'Added: ' };
</script>

<div class="grid gap-6">
  <div class="card p-5 grid gap-4">
    <div class="grid gap-4 md:grid-cols-2">
      <div class="grid gap-3 min-w-0">
        <TextField label={names.a} bind:value={s.a} rows={8} mono />
        <FileDrop label={names.fa} {accept} compact onfiles={(f) => open('a', f)} />
      </div>
      <div class="grid gap-3 min-w-0">
        <TextField label={names.b} bind:value={s.b} rows={8} mono />
        <FileDrop label={names.fb} {accept} compact onfiles={(f) => open('b', f)} />
      </div>
    </div>
    {#if fileError}<p class="hint-error" role="status">{fileError}</p>{/if}
    <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
      <Segmented label="Compare by" bind:value={s.gran} options={[{ value: 'lines', label: 'Lines' }, { value: 'words', label: 'Words' }, { value: 'chars', label: 'Characters' }]} />
      <Segmented label="View" bind:value={s.view} options={[{ value: 'split', label: 'Side by side' }, { value: 'inline', label: 'Inline' }]} />
      <button type="button" class="btn btn-ghost" onclick={swap}><span class="text-[16px] flex">{@html iSwap}</span>Swap sides</button>
    </div>
    <div class="flex flex-wrap gap-x-6">
      <Toggle label="Ignore case" bind:checked={s.ignoreCase} />
      <Toggle label="Ignore whitespace" bind:checked={s.ignoreWs} hint={s.gran === 'lines' ? 'Spacing runs, leading and trailing spaces' : 'Differences in spacing'} />
    </div>
  </div>

  {#if error}
    <div class="card p-5 text-fg-2" role="status">{error}</div>
  {:else if res && !res.r}
    <div class="card p-5 text-fg-2" role="status">These texts are too different to compare quickly. Try comparing by lines, or compare smaller parts.</div>
  {:else if r}
    <div class="card overflow-hidden min-w-0">
      <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-line">
        <p class="text-sm font-semibold" aria-live="polite">
          {#if r.same}No differences{s.ignoreCase || s.ignoreWs ? ' (with the options above)' : ''}
          {:else}<span class="text-success">{countText(r.added, g, 'added', fmtInt(r.added))}</span> · <span class="text-danger">{countText(r.removed, g, 'removed', fmtInt(r.removed))}</span>{/if}
          {#if slow}<span class="font-normal text-fg-3"> · Working…</span>{/if}
        </p>
        <CopyButton text={copyText} label="Copy diff" small />
      </div>

      <div class="overflow-auto max-h-[36rem]" tabindex="0" role="region" aria-label="Differences">
        {#if g === 'lines' && s.view === 'split'}
          <table class="w-full table-fixed font-mono text-[13px] leading-relaxed">
            <caption class="sr-only">Side-by-side line differences</caption>
            <colgroup><col class="w-10 sm:w-12" /><col /><col class="w-10 sm:w-12" /><col /></colgroup>
            <thead class="sr-only"><tr><th scope="col">Line</th><th scope="col">{names.a}</th><th scope="col">Line</th><th scope="col">{names.b}</th></tr></thead>
            <tbody>
              {#each rows as row, i (i)}
                <tr class="border-t border-line first:border-t-0 align-top">
                  <td class="px-2 text-right text-fg-3 select-none {row.l ? cellCls[row.l.t] : 'bg-subtle'}">{row.l?.n ?? ''}</td>
                  <td class="px-2 whitespace-pre-wrap [overflow-wrap:anywhere] border-r border-line {row.l ? cellCls[row.l.t] : 'bg-subtle'}">{#if row.l}<span class="sr-only">{sr[row.l.t]}</span>{row.l.text || ' '}{/if}</td>
                  <td class="px-2 text-right text-fg-3 select-none {row.r ? cellCls[row.r.t] : 'bg-subtle'}">{row.r?.n ?? ''}</td>
                  <td class="px-2 whitespace-pre-wrap [overflow-wrap:anywhere] {row.r ? cellCls[row.r.t] : 'bg-subtle'}">{#if row.r}<span class="sr-only">{sr[row.r.t]}</span>{row.r.text || ' '}{/if}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        {:else if g === 'lines'}
          <div class="font-mono text-[13px] leading-relaxed">
            {#each list as l, i (i)}
              <div class="flex {l.sign === '-' ? cellCls.del : l.sign === '+' ? cellCls.add : ''}">
                <span class="w-10 sm:w-12 shrink-0 px-2 text-right text-fg-3 select-none">{l.n}</span>
                <span class="w-5 shrink-0 text-fg-2 select-none" aria-hidden="true">{l.sign}</span>
                <span class="min-w-0 pr-2 whitespace-pre-wrap [overflow-wrap:anywhere]"><span class="sr-only">{l.sign === '-' ? sr.del : l.sign === '+' ? sr.add : ''}</span>{l.text || ' '}</span>
              </div>
            {/each}
          </div>
        {:else if s.view === 'split'}
          <div class="grid sm:grid-cols-2">
            <div class="p-4 border-b sm:border-b-0 sm:border-r border-line min-w-0">
              <p class="label">{names.a}</p>
              <div class="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed">{#each r.ops as op, i (i)}{#if op.t === 'eq'}{op.a.join('')}{:else if op.t === 'del'}<del class="bg-danger-soft rounded-xs">{op.a.join('')}</del>{/if}{/each}</div>
            </div>
            <div class="p-4 min-w-0">
              <p class="label">{names.b}</p>
              <div class="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed">{#each r.ops as op, i (i)}{#if op.t === 'eq'}{op.b.join('')}{:else if op.t === 'add'}<ins class="bg-success-soft no-underline rounded-xs">{op.b.join('')}</ins>{/if}{/each}</div>
            </div>
          </div>
        {:else}
          <div class="p-4 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed">{#each r.ops as op, i (i)}{#if op.t === 'eq'}{op.b.join('')}{:else if op.t === 'del'}<del class="bg-danger-soft rounded-xs">{op.a.join('')}</del>{:else}<ins class="bg-success-soft no-underline rounded-xs">{op.b.join('')}</ins>{/if}{/each}</div>
        {/if}
      </div>
    </div>
  {:else}
    <div class="card p-5 text-fg-2" role="status">{slow ? 'Working…' : 'Comparing…'}</div>
  {/if}
</div>
