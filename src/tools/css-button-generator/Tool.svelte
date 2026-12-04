<script lang="ts">
  import NumberInput from '../../components/NumberInput.svelte';
  import TextField from '../../components/TextField.svelte';
  import Select from '../../components/Select.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import CodeOut from '../color-tools/CodeOut.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum, fmt } from '../../lib/num';
  import { css, parseColor } from '../color-tools/color';
  import { styleAttr } from '../css-pattern-generator/logic';
  import { baseDecls, buttonCss, stateContrast, validateButton, type ShadowKind } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, {
    label: 'Get started', className: 'button',
    bg: '#1d5cf0', text: '#ffffff', hoverBg: '#1748c4', activeBg: '#123a9e', border: '#123a9e', ring: '#1d5cf0',
    padX: '24', padY: '12', radius: '10', borderWidth: '0', fontSize: '16', fontWeight: '600', shadow: 'soft',
  });

  const c = $derived({
    bg: parseColor(s.bg), text: parseColor(s.text), hoverBg: parseColor(s.hoverBg), activeBg: parseColor(s.activeBg),
    border: parseColor(s.border), ring: parseColor(s.ring),
  });
  const input = $derived(c.bg && c.text && c.hoverBg && c.activeBg && c.border && c.ring ? {
    className: s.className.trim(), bg: c.bg, text: c.text, hoverBg: c.hoverBg, activeBg: c.activeBg, border: c.border, ring: c.ring,
    padX: parseNum(s.padX), padY: parseNum(s.padY), radius: parseNum(s.radius), borderWidth: parseNum(s.borderWidth),
    fontSize: parseNum(s.fontSize), fontWeight: parseNum(s.fontWeight), shadow: s.shadow as ShadowKind,
  } : null);
  const error = $derived(!input ? 'Enter valid colours.' : validateButton(input));
  // Background and outline go through custom properties so the :hover/:active/:focus-visible classes can change them.
  const rest = $derived(input && !error ? styleAttr(baseDecls(input).filter(([p]) => p !== 'background')) : '');
  const live = $derived(input && !error
    ? `${rest}; --bg: ${css(input.bg)}; --hb: ${css(input.hoverBg)}; --ab: ${css(input.activeBg)}; --ring: 3px solid ${css(input.ring)}` : '');
  const contrast = $derived(input && !error ? stateContrast(input) : []);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-2 gap-3">
      <TextField label="Button text" bind:value={s.label} />
      <TextField label="Class name" bind:value={s.className} mono />
    </div>
    <ColorField label="Background" bind:value={s.bg} />
    <ColorField label="Text colour" bind:value={s.text} />
    <ColorField label="Hover background" bind:value={s.hoverBg} />
    <ColorField label="Active background" bind:value={s.activeBg} />
    <ColorField label="Focus ring" bind:value={s.ring} />
    <div class="grid grid-cols-2 gap-3">
      <NumberInput label="Horizontal padding" bind:value={s.padX} suffix="px" min={0} max={100} />
      <NumberInput label="Vertical padding" bind:value={s.padY} suffix="px" min={0} max={60} />
      <NumberInput label="Font size" bind:value={s.fontSize} suffix="px" min={8} max={48} />
      <NumberInput label="Font weight" bind:value={s.fontWeight} integer min={100} max={900} />
      <NumberInput label="Radius" bind:value={s.radius} suffix="px" min={0} max={999} />
      <NumberInput label="Border width" bind:value={s.borderWidth} suffix="px" min={0} max={12} />
    </div>
    {#if parseNum(s.borderWidth) > 0}<ColorField label="Border colour" bind:value={s.border} />{/if}
    <Select label="Shadow" bind:value={s.shadow} options={[{ value: 'none', label: 'None' }, { value: 'soft', label: 'Soft' }, { value: 'raised', label: 'Raised' }]} />
  </div>

  <div class="grid gap-4 min-w-0">
    {#if error || !input}
      <div class="card p-5 text-fg-2" role="status">{error}</div>
    {:else}
      <section class="card grid gap-5 p-6" aria-label="Preview">
        <div class="grid min-h-28 place-items-center rounded-md bg-subtle p-6">
          <button type="button" style={live}
            class="[background:var(--bg)] hover:[background:var(--hb)] active:[background:var(--ab)] active:[transform:translateY(1px)] focus-visible:[outline:var(--ring)] focus-visible:[outline-offset:2px]">{s.label || 'Button'}</button>
        </div>
        <p class="hint -mt-2 text-center">Hover, press and Tab to it to see each state.</p>
        <div class="grid grid-cols-3 gap-3 text-center text-[12px] text-fg-3">
          {#each [{ name: 'Hover', bg: input.hoverBg, extra: '' }, { name: 'Active', bg: input.activeBg, extra: 'transform: translateY(1px)' }, { name: 'Focus', bg: input.bg, extra: `outline: 3px solid ${css(input.ring)}; outline-offset: 2px` }] as st (st.name)}
            <div class="grid justify-items-center gap-2">
              <span style="{rest}; background: {css(st.bg)}; {st.extra}">{s.label || 'Button'}</span>
              <span>{st.name}</span>
            </div>
          {/each}
        </div>
      </section>
      <div class="card p-4 text-sm" aria-live="polite">
        <p class="font-semibold mb-1">Text contrast (WCAG)</p>
        <ul class="grid gap-1 sm:grid-cols-3">
          {#each contrast as x (x.state)}
            <li>{x.state}: <span class="font-mono">{fmt(x.ratio, { max: 2 })}:1</span> <span class={x.ratio >= 4.5 ? 'text-success' : 'text-danger'}>{x.ratio >= 4.5 ? 'AA pass' : x.ratio >= 3 ? 'large text only' : 'fail'}</span></li>
          {/each}
        </ul>
      </div>
      <CodeOut code={buttonCss(input)} />
    {/if}
  </div>
</div>
