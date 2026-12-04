<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { STYLES, toPlain, isUpsideDown, type Style } from './logic';

  // Presets: `featured` lists style ids shown first; `mode: 'plain'` turns styled text back into plain text.
  let { slug, featured = '', mode = '' }: { slug: string; featured?: string; mode?: string } = $props();
  const plain = mode === 'plain';
  const s = toolState(slug, { text: plain ? '𝓗𝓪𝓵𝓸 𝓣𝓸𝓸𝓵𝓼 ⓡⓞⓒⓚ' : 'Halo Tools' });

  const top = featured ? featured.split(',').map((id) => STYLES.find((x) => x.id === id)).filter((x): x is Style => !!x) : [];
  const rest = STYLES.filter((x) => !top.includes(x));
  const sample = $derived(s.text || 'Type something');
  const back = $derived(plain ? toPlain(s.text) : '');
</script>

{#snippet rows(list: Style[])}
  <ul class="divide-y divide-line">
    {#each list as st (st.id)}
      {@const out = st.convert(sample)}
      <li class="flex items-center gap-3 px-4 py-3 min-w-0">
        <div class="min-w-0 flex-1">
          <p class="text-[13px] font-medium text-fg-2">{st.name}</p>
          <p class="mt-0.5 text-lg leading-snug [overflow-wrap:anywhere]">{out}</p>
        </div>
        <CopyButton text={s.text ? out : ''} iconOnly label="Copy {st.name}" />
      </li>
    {/each}
  </ul>
{/snippet}

{#if plain}
  <div class="grid gap-6 lg:grid-cols-2 lg:items-start">
    <div class="card p-5 grid gap-4">
      <TextField label="Fancy text" bind:value={s.text} rows={5} hint="Paste bold, italic, cursive, bubble, small caps, upside-down or struck-through text." />
    </div>
    <div class="grid gap-4 min-w-0">
      {#if s.text.trim()}
        <ResultCard label="Plain text" value={back} size="md" tone="primary"
          sub={isUpsideDown(s.text) ? 'Upside-down text detected: flipped back and put in reading order.' : back === s.text ? 'Nothing to change: this is already plain text.' : ''} />
      {:else}
        <div class="card p-5 text-fg-2" role="status">Paste some styled text to turn it back into plain letters.</div>
      {/if}
    </div>
  </div>
{:else}
  <div class="grid gap-5">
    <div class="card p-5 grid gap-4">
      <TextField label="Text" bind:value={s.text} rows={2} hint="Letters A–Z and digits are restyled; other characters stay as they are." />
    </div>
    {#if top.length}
      <div class="card overflow-hidden border-primary/30">{@render rows(top)}</div>
      <details class="card overflow-hidden">
        <summary class="flex items-center px-4 min-h-12 font-semibold text-sm cursor-pointer">More styles ({rest.length})</summary>
        <div class="border-t border-line">{@render rows(rest)}</div>
      </details>
    {:else}
      <div class="card overflow-hidden">{@render rows(STYLES)}</div>
    {/if}
  </div>
{/if}
