<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import Select from '../../components/Select.svelte';
  import TextField from '../../components/TextField.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { typeScale, validateScale, scaleCss, fluidScale, fluidCss, validateFluid, RATIOS } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    base: '16', ratio: 'major-third', custom: '1.2', up: '5', down: '2', root: '16',
    fluid: false, smallBase: '16', smallRatio: 'minor-third', minVw: '320', maxVw: '1280',
    sample: 'The quick brown fox',
  });

  const ratioOptions = [...RATIOS.map((r) => ({ value: r.id, label: `${r.name} (${fmt(r.value, { max: 3 })})` })), { value: 'custom', label: 'Custom' }];
  const ratioOf = (id: string) => (id === 'custom' ? parseNum(s.custom) : RATIOS.find((r) => r.id === id)?.value ?? NaN);

  const base = $derived(parseNum(s.base));
  const ratio = $derived(ratioOf(s.ratio));
  const root = $derived(parseNum(s.root));
  const f = $derived({ base: parseNum(s.smallBase), ratio: ratioOf(s.smallRatio), minVw: parseNum(s.minVw), maxVw: parseNum(s.maxVw) });
  const error = $derived(
    validateScale(base, ratio, parseNum(s.up), parseNum(s.down))
      ?? (!(root > 0) ? 'Root font size must be greater than 0' : null)
      ?? (s.fluid ? validateFluid(f) : null),
  );
  const steps = $derived(error ? [] : typeScale(base, ratio, parseNum(s.up), parseNum(s.down), root));
  const fluid = $derived(s.fluid && !error ? fluidScale(steps, f, root) : []);
  const css = $derived(error ? '' : s.fluid ? fluidCss(fluid) : scaleCss(steps));
  const label = (i: number) => (i === 0 ? 'Base' : i > 0 ? `+${i}` : `${i}`);
  const cols: { key: string; label: string; right?: boolean }[] = $derived(s.fluid
    ? [{ key: 'step', label: 'Step' }, { key: 'small', label: 'Small screen', right: true }, { key: 'large', label: 'Large screen', right: true }, { key: 'css', label: 'CSS' }]
    : [{ key: 'step', label: 'Step' }, { key: 'px', label: 'Pixels', right: true }, { key: 'rem', label: 'Rem', right: true }]);
  const rows: Record<string, string>[] = $derived(s.fluid
    ? fluid.map((x) => ({ step: label(x.step), small: `${fmt(x.small, { max: 2 })}px`, large: `${fmt(x.large, { max: 2 })}px`, css: x.css }))
    : steps.map((x) => ({ step: label(x.step), px: `${fmt(x.px, { max: 2 })}px`, rem: `${fmt(x.rem, { max: 4 })}rem` })));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Base size" bind:value={s.base} suffix="px" min={0.0001} />
      <NumberInput label="Root font size" bind:value={s.root} suffix="px" min={0.0001} />
    </div>
    <Select label="Scale ratio" bind:value={s.ratio} options={ratioOptions} />
    {#if s.ratio === 'custom'}
      <NumberInput label="Custom ratio" bind:value={s.custom} min={1.0001} hint="Any number above 1, e.g. 1.15." />
    {/if}
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Steps up" bind:value={s.up} integer min={0} max={12} />
      <NumberInput label="Steps down" bind:value={s.down} integer min={0} max={12} />
    </div>
    <TextField label="Specimen text" bind:value={s.sample} />
    <div class="border-t border-line pt-4 grid gap-4">
      <Toggle label="Fluid with clamp()" bind:checked={s.fluid} hint="Use a second scale on small screens and grow between them." />
      {#if s.fluid}
        <div class="grid grid-cols-2 gap-3">
          <NumberInput label="Small-screen base" bind:value={s.smallBase} suffix="px" min={0.0001} />
          <Select label="Small-screen ratio" bind:value={s.smallRatio} options={ratioOptions.filter((o) => o.value !== 'custom')} />
          <NumberInput label="Min viewport" bind:value={s.minVw} suffix="px" min={0} />
          <NumberInput label="Max viewport" bind:value={s.maxVw} suffix="px" min={1} />
        </div>
      {/if}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <section class="card p-5 grid gap-3 min-w-0 overflow-hidden" aria-labelledby="ts-spec">
        <h2 id="ts-spec" class="text-sm font-semibold">Specimen{s.fluid ? ' (live at this window width)' : ''}</h2>
        {#each steps as st, i (st.step)}
          <div class="flex items-baseline gap-3 min-w-0">
            <span class="w-12 shrink-0 text-[12px] font-medium text-fg-3 tabular-nums">{label(st.step)}</span>
            <p class="min-w-0 truncate leading-tight" class:font-bold={st.step > 0}
              style:font-size={s.fluid ? fluid[i]?.css : `${st.px}px`}>{s.sample || 'Aa'}</p>
          </div>
        {/each}
      </section>
      <!-- Plain table (DataTable would ship its CSV export code, unused here). -->
      <div class="card overflow-auto" tabindex="0" role="region" aria-label="Steps">
        <table class="w-full text-sm">
          <caption class="px-4 py-2.5 border-b border-line text-left text-sm font-semibold">Steps</caption>
          <thead class="bg-subtle text-fg-2 text-[13px]">
            <tr>{#each cols as c (c.key)}<th scope="col" class="px-4 py-2 font-medium whitespace-nowrap {c.right ? 'text-right' : 'text-left'}">{c.label}</th>{/each}</tr>
          </thead>
          <tbody>
            {#each rows as r, i (i)}
              <tr class="border-t border-line">{#each cols as c (c.key)}<td class="px-4 py-2 whitespace-nowrap {c.right ? 'text-right' : ''}">{r[c.key]}</td>{/each}</tr>
            {/each}
          </tbody>
        </table>
      </div>
      <CodeOut title="CSS variables" code={css} />
    {/if}
  </div>
</div>
