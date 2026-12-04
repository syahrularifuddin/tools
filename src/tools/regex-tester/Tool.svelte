<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import { latestWorker } from '../../lib/worker';
  import { FLAG_LIST, cleanFlags, compile, runRegex, type RegexReq, type RegexRes } from './logic';

  // `mode` set = preset page (regex-match-extractor, regex-splitter) locked to one view.
  let { slug, mode: fixed = '' }: { slug: string; mode?: string } = $props();

  const EMAIL = '(?<user>[\\w.+-]+)@(?<domain>[\\w-]+(?:\\.[\\w-]+)+)';
  const defaults = fixed === 'split'
    ? { pattern: '\\s*[,;\\n]\\s*', flags: 'g', text: 'apples, bananas; cherries,\ndates;;  figs', dropEmpty: true }
    : { pattern: EMAIL, flags: 'g', text: 'Write to ana@example.com or budi.s@example.org.\nBilling: billing@example.com, cc ana@example.com', dropEmpty: false };
  const s = toolState(slug, { ...defaults, replacement: '$<user> at $<domain>', group: '0', unique: fixed === 'extract', tab: fixed || 'matches' });
  const view = $derived(fixed || s.tab);

  const FLAG_INFO: Record<string, string> = {
    g: 'global: all matches', i: 'ignore case', m: 'multiline: ^ and $ match at line breaks', s: 'dotAll: . matches line breaks',
    u: 'Unicode', v: 'Unicode sets (newer u)', y: 'sticky: match only at lastIndex',
  };
  function toggleFlag(f: string) {
    let fl = s.flags.includes(f) ? s.flags.replace(f, '') : s.flags + f;
    if (f === 'u' && fl.includes('u')) fl = fl.replace('v', '');
    if (f === 'v' && fl.includes('v')) fl = fl.replace('u', '');
    s.flags = cleanFlags(fl);
  }

  const compiled = $derived(compile(s.pattern, s.flags));
  const syntaxError = $derived(typeof compiled === 'string' ? compiled : '');
  // The explainer loads when the disclosure is first opened.
  let explain = $state<typeof import('./explain').explainRegex | null>(null);
  const tokens = $derived(explain && !syntaxError ? explain(s.pattern) : []);
  function onToggle(e: Event) {
    if ((e.currentTarget as HTMLDetailsElement).open && !explain) import('./explain').then((m) => (explain = m.explainRegex)).catch(() => {});
  }

  const run = latestWorker<RegexReq | null, RegexRes | null>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
  const request = (): RegexReq => ({ pattern: s.pattern, flags: s.flags, text: s.text, replacement: s.replacement, group: s.group, unique: s.unique, dropEmpty: s.dropEmpty });
  // The default is matched here so the prerendered page already shows results; edits go through the worker.
  let res = $state<RegexRes | null>(runRegex(request()));
  let slow = $state(false);
  let stopped = $state('');

  $effect(() => {
    const req = request();
    if (syntaxError) return;
    stopped = '';
    let timedOut = false;
    const t1 = setTimeout(() => (slow = true), 150);
    // A worker can't be interrupted, only terminated: a cancel request replaces (and kills) a stuck one.
    const t2 = setTimeout(() => { timedOut = true; run(null).catch(() => {}); }, 1500);
    run(req).then((r) => { res = r; })
      .catch((e: Error) => {
        if (timedOut) { res = null; stopped = 'Stopped after 1.5 seconds: the pattern is too slow on this text. Nested quantifiers like (a+)+ often cause this (catastrophic backtracking).'; }
        else if (e.message !== 'superseded') { res = null; stopped = e.message; }
      })
      .finally(() => { clearTimeout(t1); clearTimeout(t2); slow = false; });
    return () => { clearTimeout(t1); clearTimeout(t2); };
  });

  const SHOW = 200;
  const groupOptions = $derived([{ value: '0', label: 'Whole match' }, ...(res?.groupLabels ?? []).map((g, k) => ({ value: g, label: g === String(k + 1) ? `Group ${g}` : `Group ${k + 1} (${g})` })).filter((o, k, all) => all.findIndex((x) => x.value === o.value) === k)]);
  const tabs = [{ value: 'matches', label: 'Matches' }, { value: 'replace', label: 'Replace' }, { value: 'extract', label: 'Extract' }, { value: 'split', label: 'Split' }];
  const plural = (n: number, w: string) => `${fmtInt(n)} ${w}${n === 1 ? '' : 'es'}`;
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Pattern" bind:value={s.pattern} mono error={syntaxError} placeholder="[a-z]+" />
    <div role="group" aria-label="Flags">
      <p class="label">Flags</p>
      <div class="flex flex-wrap gap-1.5">
        {#each FLAG_LIST as f (f)}
          <button type="button" class="chip font-mono" aria-pressed={s.flags.includes(f)} title={FLAG_INFO[f]} aria-label="{f} flag, {FLAG_INFO[f]}" onclick={() => toggleFlag(f)}>{f}</button>
        {/each}
      </div>
      <p class="hint font-mono">/{s.pattern}/{cleanFlags(s.flags)}</p>
    </div>
    <TextField label="Test text" bind:value={s.text} rows={6} mono />
    {#if view === 'replace'}
      <TextField label="Replacement" bind:value={s.replacement} mono hint="$1, $2… insert groups; $<name> a named group; $& the whole match." />
    {:else if view === 'extract'}
      <Select label="Capture group" bind:value={s.group} options={groupOptions} />
      <Toggle label="Remove duplicates" bind:checked={s.unique} />
    {:else if view === 'split'}
      <Toggle label="Remove empty parts" bind:checked={s.dropEmpty} />
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !fixed}<Tabs id="rx" label="Result" bind:value={s.tab} options={tabs} />{/if}
    <div class="grid gap-4" role={fixed ? undefined : 'tabpanel'} id={fixed ? undefined : 'rx-panel'} aria-labelledby={fixed ? undefined : `rx-${s.tab}`}>
      {#if syntaxError}
        <div class="card p-5 text-fg-2" role="status">Fix the pattern: {syntaxError}</div>
      {:else if stopped}
        <div class="card p-5 text-fg-2" role="status">{stopped}</div>
      {:else if !res}
        <div class="card p-5 text-fg-2" role="status">{slow ? 'Working…' : ''}</div>
      {:else if view === 'matches'}
        <ResultCard label="Matches" tone="primary" copy={null} value={plural(res.total, 'match')}
          sub={res.total ? `${res.groupLabels.length} capture group${res.groupLabels.length === 1 ? '' : 's'}${res.capped ? ` · details for the first ${fmtInt(res.matches.length)}` : ''}${slow ? ' · Working…' : ''}` : 'No match in the test text.'} />
        <div class="card p-4 min-w-0">
          <p class="eyebrow mb-2">Highlighted</p>
          <pre class="font-mono text-sm whitespace-pre-wrap break-words max-h-72 overflow-auto" tabindex="0" role="region" aria-label="Test text with matches highlighted">{#each res.segments as seg, i (i)}{#if seg.hit === null}{seg.text}{:else}<mark class="rounded-xs px-px text-fg {seg.hit % 2 ? 'bg-warn-soft' : 'bg-primary-soft'} ring-1 ring-primary/30">{seg.text}</mark>{/if}{/each}</pre>
        </div>
        {#if res.matches.length}
          <ol class="card divide-y divide-line" aria-label="Match details">
            {#each res.matches.slice(0, SHOW) as m, i (i)}
              <li class="px-4 py-2.5 grid gap-1 min-w-0">
                <div class="flex items-baseline gap-3 min-w-0">
                  <span class="text-xs text-fg-3 tabular shrink-0">#{i + 1}</span>
                  <code class="font-mono text-sm break-all flex-1 min-w-0">{m.text === '' ? '(empty)' : m.text}</code>
                  <span class="text-xs text-fg-3 tabular shrink-0">{m.index}–{m.end}</span>
                </div>
                {#if m.groups.length}
                  <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 pl-7 text-[13px]">
                    {#each m.groups as g, gi (gi)}
                      <dt class="text-fg-2">{g.name}</dt><dd class="font-mono break-all min-w-0">{g.value ?? '(no match)'}</dd>
                    {/each}
                  </dl>
                {/if}
              </li>
            {/each}
          </ol>
          {#if res.matches.length > SHOW}<p class="hint">Showing the first {SHOW} matches.</p>{/if}
        {/if}
      {:else if view === 'replace'}
        <ResultCard label="Replaced text" value={plural(res.total, 'match') + ' replaced'} copy={res.replaced} size="md" tone="primary">
          <pre class="mt-3 font-mono text-sm whitespace-pre-wrap break-words max-h-80 overflow-auto bg-surface border border-line rounded-md p-3" tabindex="0" role="region" aria-label="Replaced text">{res.replaced}</pre>
        </ResultCard>
        {#if !s.flags.includes('g') && res.total}<p class="hint">Without the g flag only the first match is replaced.</p>{/if}
      {:else if view === 'extract'}
        <ResultCard label="Extracted values" value={`${fmtInt(res.extracted.length)} value${res.extracted.length === 1 ? '' : 's'}`} copy={res.extracted.join('\n') || null} size="md" tone="primary">
          {#if res.extracted.length}
            <pre class="mt-3 font-mono text-sm whitespace-pre-wrap break-words max-h-80 overflow-auto bg-surface border border-line rounded-md p-3" tabindex="0" role="region" aria-label="Extracted values">{res.extracted.join('\n')}</pre>
          {:else}
            <p class="mt-2 text-[13px] text-fg-2">No match{res.total ? ' captured by this group' : ' in the test text'}.</p>
          {/if}
        </ResultCard>
        {#if !s.flags.includes('g')}<p class="hint">Turn on the g flag to extract every match, not just the first.</p>{/if}
      {:else}
        <ResultCard label="Parts" value={`${fmtInt(res.parts.length)} part${res.parts.length === 1 ? '' : 's'}`} copy={res.parts.join('\n')} size="md" tone="primary" />
        <ol class="card divide-y divide-line" aria-label="Parts">
          {#each res.parts.slice(0, SHOW) as p, i (i)}
            <li class="flex items-baseline gap-3 px-4 py-2 min-w-0"><span class="text-xs text-fg-3 tabular shrink-0 w-8">{i + 1}</span><code class="font-mono text-sm whitespace-pre-wrap break-all min-w-0">{p === '' ? '(empty)' : p}</code></li>
          {/each}
        </ol>
        {#if res.parts.length > SHOW}<p class="hint">Showing the first {SHOW} parts; Copy gets them all.</p>{/if}
        {#if res.groupLabels.length}<p class="hint">Capture groups in the pattern are included as parts too (JavaScript split behaviour). Use (?:…) to avoid that.</p>{/if}
      {/if}
    </div>

    {#if !syntaxError && s.pattern}
      <details class="card" ontoggle={onToggle}>
        <summary class="flex items-center px-5 min-h-12 font-semibold text-sm cursor-pointer">Pattern explained</summary>
        <ul class="px-5 pb-4 grid gap-1.5">
          {#each tokens as t, i (i)}
            <li class="flex items-baseline gap-3 min-w-0 text-[13px]" style:padding-left="{t.depth * 1}rem">
              <code class="font-mono bg-subtle rounded-xs px-1.5 py-0.5 break-all shrink-0 max-w-[45%]">{t.text}</code><span class="text-fg-2 min-w-0">{t.desc}</span>
            </li>
          {/each}
        </ul>
      </details>
    {/if}
  </div>
</div>
