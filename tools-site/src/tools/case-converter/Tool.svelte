<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { cases, convertCase } from './logic';

  // `focus` set = preset page (e.g. camel-case): that case is the headline, the rest follow.
  let { slug, focus = '' }: { slug: string; focus?: string } = $props();
  const s = toolState(slug, { text: 'Halo Tools turns plain text into any case' });
  const main = $derived(cases.find((c) => c.id === focus));
  const rows = $derived(cases.filter((c) => c.id !== focus).map((c) => ({ ...c, out: convertCase(s.text, c.id) })));
  const mainOut = $derived(main ? convertCase(s.text, main.id) : '');
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Text" bind:value={s.text} rows={8} hint="Each line is converted on its own." />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if !s.text.trim()}
      <div class="card p-5 text-fg-2" role="status">Type or paste some text to convert.</div>
    {:else}
      {#if main}
        <ResultCard label={main.name} tone="primary" size="md" value={mainOut || '—'} copy={mainOut || null} />
      {/if}
      <section aria-labelledby="cases-h">
        <h2 id="cases-h" class="text-sm font-semibold mb-2">{main ? 'Other cases' : 'Every case'}</h2>
        <ul class="card divide-y divide-line">
          {#each rows as r (r.id)}
            <li class="flex items-start gap-3 px-4 py-2.5">
              <div class="flex-1 min-w-0">
                <p class="text-[13px] text-fg-2">{r.name}</p>
                <p class="font-mono text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{r.out || '—'}</p>
              </div>
              <CopyButton text={r.out} iconOnly label="Copy {r.name}" />
            </li>
          {/each}
        </ul>
      </section>
    {/if}
  </div>
</div>
