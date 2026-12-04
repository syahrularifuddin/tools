<script lang="ts">
  import Select from '../../components/Select.svelte';
  import TextField from '../../components/TextField.svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { STACKS, PAIRS, stack, validate, pairCss, ratio } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    pair: 'editorial', heading: 'didone', body: 'humanist',
    title: 'Small tools, done properly',
    text: 'Good type pairs contrast in one way and agree in another. Here the heading sets the mood while the body font does the quiet work of carrying long paragraphs without tiring the eye.',
    hSize: '40', bSize: '17', lh: '1.6',
  });

  const pair = $derived(PAIRS.find((p) => p.id === s.pair));
  const hId = $derived(pair ? pair.heading : s.heading);
  const bId = $derived(pair ? pair.body : s.body);
  const z = $derived({ heading: parseNum(s.hSize), body: parseNum(s.bSize), lineHeight: parseNum(s.lh) });
  const error = $derived(validate(z));
  const css = $derived(error ? '' : pairCss(hId, bId, z));
  const stackOpts = STACKS.map((x) => ({ value: x.id, label: x.name }));
  const r = $derived(ratio(z));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <Select label="Pairing" bind:value={s.pair} options={[...PAIRS.map((p) => ({ value: p.id, label: p.name })), { value: 'custom', label: 'Custom' }]} />
    {#if !pair}
      <div class="grid grid-cols-2 gap-3">
        <Select label="Heading font" bind:value={s.heading} options={stackOpts} />
        <Select label="Body font" bind:value={s.body} options={stackOpts} />
      </div>
    {/if}
    <TextField label="Heading text" bind:value={s.title} />
    <TextField label="Body text" bind:value={s.text} rows={4} />
    <div class="grid grid-cols-3 gap-3">
      <NumberInput label="Heading size" bind:value={s.hSize} suffix="px" min={8} max={160} />
      <NumberInput label="Body size" bind:value={s.bSize} suffix="px" min={8} max={48} />
      <NumberInput label="Line height" bind:value={s.lh} min={0.8} max={3} />
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <ResultCard tone="primary" size="md" label="Pairing" value="{stack(hId).name} + {stack(bId).name}" copy={null}
        sub="Heading is {fmt(r, { max: 2 })}× the body size{r < 1.5 ? ', a weak contrast; try 1.5× or more' : ''}" />
      <section class="card p-6 min-w-0" aria-label="Preview">
        <div class="font-bold break-words" style:font-family={stack(hId).css} style:font-size="{z.heading}px" style:line-height="1.15">{s.title}</div>
        <p class="mt-4 break-words" style:font-family={stack(bId).css} style:font-size="{z.body}px" style:line-height={z.lineHeight}>{s.text}</p>
      </section>
      {#if pair}<p class="text-sm text-fg-2">{pair.why}</p>{/if}
      <CodeOut code={css} />
    {/if}

    <section aria-labelledby="all-h">
      <h2 id="all-h" class="text-sm font-semibold mb-2">All pairings</h2>
      <ul class="grid gap-2 sm:grid-cols-2">
        {#each PAIRS as p (p.id)}
          <li>
            <button type="button" class="card w-full p-3 text-left hover:border-primary {s.pair === p.id ? 'border-primary bg-tint' : ''}"
              aria-pressed={s.pair === p.id} onclick={() => (s.pair = p.id)}>
              <span class="block text-lg font-bold" style:font-family={stack(p.heading).css}>{p.name}</span>
              <span class="block text-sm text-fg-2" style:font-family={stack(p.body).css}>{stack(p.heading).name} + {stack(p.body).name}</span>
            </button>
          </li>
        {/each}
      </ul>
    </section>
  </div>
</div>
