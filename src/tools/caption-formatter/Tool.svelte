<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import Segmented from '../../components/Segmented.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtInt } from '../../lib/num';
  import { graphemes, stats } from '../social-character-counter/logic';
  import { formatCaption, type Filler, type HashtagMode } from './logic';

  // `mode: 'breaks'` = line-break-formatter preset: only the line-break options.
  let { slug, mode = '' }: { slug: string; mode?: string } = $props();
  const breaks = mode === 'breaks';
  const s = toolState(slug, {
    text: breaks
      ? 'Three things I learned this week:\n\n\n1. Rest is part of the work.\n   (Yes, really.)\n\n2. Write it down before you forget.   \n\n3. Ship the small version first.'
      : 'Sunday market haul 🍓 #weekend\n\n\nFresh strawberries, too many tomatoes and one very good loaf.   \n\nWhat did you pick up this week? #farmersmarket #localfood\n#weekend',
    filler: 'braille', collapse: true, keepIndent: breaks, hashtags: 'end',
  });

  const r = $derived(formatCaption(s.text, { filler: s.filler as Filler, collapse: s.collapse, keepIndent: s.keepIndent, hashtags: breaks ? 'keep' : (s.hashtags as HashtagMode) }));
  const st = $derived(stats(r.text));
  const preview = $derived.by(() => {
    const g = graphemes(r.text.split('\n').filter((l) => l.replace(/[\u2800\u3164]/g, '').trim()).join(' '));
    return g.length > 125 ? g.slice(0, 125).join('') + '…' : '';
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label={breaks ? 'Text' : 'Caption'} bind:value={s.text} rows={10} />
    <Select label="Blank line filler" bind:value={s.filler} options={[
      { value: 'braille', label: 'Braille blank, U+2800 (invisible)' },
      { value: 'hangul', label: 'Hangul filler, U+3164 (invisible)' },
      { value: 'dot', label: 'Dot (.)' },
      { value: 'none', label: 'Nothing (leave lines empty)' },
    ]} />
    {#if !breaks}
      <Segmented label="Hashtags" bind:value={s.hashtags} options={[{ value: 'end', label: 'Move to the end' }, { value: 'keep', label: 'Leave in place' }, { value: 'remove', label: 'Remove' }]} />
    {/if}
    <div class="grid">
      <Toggle label="At most one blank line in a row" bind:checked={s.collapse} />
      <Toggle label="Keep indentation" bind:checked={s.keepIndent} hint="Leading spaces become blank characters so they aren't stripped." />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    <div class="rounded-lg border p-4 sm:p-5 min-w-0 bg-tint border-primary/20 grid gap-3">
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-[13px] font-medium text-fg-2">{breaks ? 'Formatted text' : 'Formatted caption'}</h2>
        <CopyButton text={r.text} label="Copy" small />
      </div>
      {#if r.text}
        <pre class="whitespace-pre-wrap [overflow-wrap:anywhere] font-sans text-[15px] leading-relaxed">{r.text}</pre>
      {:else}
        <p class="text-fg-2">Type or paste text to format it.</p>
      {/if}
      <p class="text-[13px] text-fg-2" aria-live="polite">
        {`Blank lines filled: ${r.filled} · ${fmtInt(st.characters)} / 2,200 characters${breaks ? '' : ` · Hashtags: ${st.hashtags}/30`}`}
      </p>
    </div>
    {#if !breaks && preview}
      <div class="card p-4">
        <h2 class="text-[13px] font-medium text-fg-2">Shown before "more" (about 125 characters)</h2>
        <p class="mt-1 text-sm [overflow-wrap:anywhere]">{preview}</p>
      </div>
    {/if}
  </div>
</div>
