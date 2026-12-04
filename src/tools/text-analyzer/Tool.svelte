<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { analyze, fleschLabel, fmtDuration, type AnalyzeReq, type Stats } from './logic';
  import { offload } from './offload.svelte';

  // `focus` set = preset page (e.g. word-counter): that number is the headline.
  let { slug, focus = 'words' }: { slug: string; focus?: string } = $props();
  const s = toolState(slug, {
    text: 'Halo Tools counts your words as you type. It also measures characters, sentences and paragraphs.\n\nPaste an essay, a caption or a whole chapter: everything stays on this device.',
    wpm: '238', speakWpm: '150', skipCommon: true,
  });
  const speed = (v: string, d: number) => { const n = parseNum(v); return Number.isFinite(n) && n > 0 ? n : d; };
  const job = offload<AnalyzeReq, Stats>(
    () => ({ text: s.text, wpm: speed(s.wpm, 238), speakWpm: speed(s.speakWpm, 150), skipCommon: s.skipCommon }),
    (r) => analyze(r.text, r),
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
  );
  const r = $derived(job.value);
  const plural = (n: number, one: string, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`;

  type Metric = { id: string; label: string; value: (x: Stats) => string; sub?: (x: Stats) => string };
  const metrics: Metric[] = [
    { id: 'words', label: 'Words', value: (x) => fmt(x.words), sub: (x) => `${plural(x.chars, 'character')} · ${plural(x.sentences, 'sentence')}` },
    { id: 'chars', label: 'Characters', value: (x) => fmt(x.chars), sub: (x) => `${fmt(x.charsNoSpaces)} without spaces · ${plural(x.bytes, 'byte')} in UTF-8` },
    { id: 'charsNoSpaces', label: 'Characters without spaces', value: (x) => fmt(x.charsNoSpaces) },
    { id: 'reading', label: 'Reading time', value: (x) => fmtDuration(x.readingSec), sub: (x) => `At ${fmt(speed(s.wpm, 238))} words per minute · ${plural(x.words, 'word')}` },
    { id: 'speaking', label: 'Speaking time', value: (x) => fmtDuration(x.speakingSec) },
    { id: 'sentences', label: 'Sentences', value: (x) => fmt(x.sentences), sub: (x) => `${x.sentences ? fmt(x.words / x.sentences, { max: 1 }) : '0'} words per sentence on average` },
    { id: 'paragraphs', label: 'Paragraphs', value: (x) => fmt(x.paragraphs), sub: (x) => `Separated by blank lines · ${plural(x.lines, 'line')} · ${plural(x.words, 'word')}` },
    { id: 'lines', label: 'Lines', value: (x) => fmt(x.lines), sub: (x) => `Not counting empty lines · ${plural(x.words, 'word')}` },
    { id: 'bytes', label: 'Bytes (UTF-8)', value: (x) => fmt(x.bytes) },
    { id: 'avg', label: 'Average word length', value: (x) => `${fmt(x.avgWordLen, { max: 1 })} chars` },
  ];
  const head = $derived(metrics.find((m) => m.id === focus) ?? metrics[0]);
  const rest = $derived(metrics.filter((m) => m !== head));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text" bind:value={s.text} rows={12} placeholder="Type or paste text" />
    <div class="grid grid-cols-2 gap-4">
      <NumberInput label="Reading speed" bind:value={s.wpm} min={1} suffix="wpm" />
      <NumberInput label="Speaking speed" bind:value={s.speakWpm} min={1} suffix="wpm" />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !r}
      <div class="card p-5 text-fg-2" role="status">Counting…</div>
    {:else}
      <ResultCard label={head.label} tone="primary" value={head.value(r)} sub={head.sub?.(r) ?? ''} />
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {#each rest as m (m.id)}
          <ResultCard size="sm" label={m.label} value={m.value(r)} copy={null} />
        {/each}
      </div>

      <div class="card p-4 sm:p-5">
        <p class="text-[13px] font-medium text-fg-2">Flesch reading ease</p>
        {#if r.flesch === null}
          <p class="mt-1 text-sm text-fg-2">Needs at least three words of English text.</p>
        {:else}
          <p class="mt-1 text-lg font-bold tabular">{fmt(r.flesch, { max: 1 })} <span class="text-sm font-medium text-fg-2">{fleschLabel(r.flesch)}</span></p>
          <p class="mt-1 text-[13px] text-fg-3">0–100 scale; higher is easier. 60–70 is plain English.</p>
        {/if}
      </div>

      <section class="card" aria-labelledby="top-words-h">
        <div class="flex flex-wrap items-center justify-between gap-x-3 px-4 py-1.5 border-b border-line">
          <h2 id="top-words-h" class="text-sm font-semibold">Top words</h2>
          <Toggle label="Skip common words" bind:checked={s.skipCommon} />
        </div>
        {#if r.top.length}
          <ol class="divide-y divide-line text-sm">
            {#each r.top as t, i (t.word)}
              <li class="flex items-center gap-3 px-4 py-2">
                <span class="w-6 text-fg-3 tabular">{i + 1}</span>
                <span class="flex-1 min-w-0 truncate">{t.word}</span>
                <span class="tabular font-medium">{fmt(t.count)}×</span>
              </li>
            {/each}
          </ol>
        {:else}
          <p class="px-4 py-3 text-sm text-fg-2">No words yet.</p>
        {/if}
      </section>
      {#if job.busy}<p class="text-[13px] text-fg-3" aria-live="polite">Updating…</p>{/if}
    {/if}
  </div>
</div>
