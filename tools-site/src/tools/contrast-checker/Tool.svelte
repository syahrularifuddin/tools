<script lang="ts">
  import ResultCard from '../../components/ResultCard.svelte';
  import ColorField from '../color-tools/ColorField.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { iCheck, iX, iSwap } from '../../lib/icons';
  import { parseColor, toHex, textOn, over, num, type Rgba } from '../color-tools/color';
  import { contrastRatio, wcagChecks, apca, apcaUse, suggest } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { fg: '#1d5cf0', bg: '#ffffff' });

  const fg = $derived(parseColor(s.fg));
  const bg = $derived(parseColor(s.bg));
  const white: Rgba = { r: 255, g: 255, b: 255, a: 1 };
  // What is actually painted: translucent colours blended the same way the ratio is computed.
  const bgSolid = $derived(bg ? over(bg, white) : null);
  const fgSolid = $derived(fg && bgSolid ? over(fg, bgSolid) : null);
  const ratio = $derived(fg && bg ? contrastRatio(fg, bg) : NaN);
  const checks = $derived(Number.isFinite(ratio) ? wcagChecks(ratio) : []);
  const lc = $derived(fg && bg ? apca(fg, bg) : 0);
  const fixes = $derived(fg && bgSolid ? [
    { label: 'AA (4.5:1)', need: 4.5, c: suggest(fg, bgSolid, 4.5) },
    { label: 'AAA (7:1)', need: 7, c: suggest(fg, bgSolid, 7) },
  ] : []);
  const verdict = $derived(ratio >= 7 ? 'Passes AAA for all text' : ratio >= 4.5 ? 'Passes AA for all text' : ratio >= 3 ? 'Large text and UI only' : 'Fails every WCAG level');
  function swap() { [s.fg, s.bg] = [s.bg, s.fg]; }
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <ColorField label="Text colour" bind:value={s.fg} hint="Translucent colours are blended over the background." />
    <ColorField label="Background" bind:value={s.bg} />
    <button type="button" class="btn btn-secondary btn-sm justify-self-start" onclick={swap}>
      <span class="text-[16px] flex">{@html iSwap}</span><span>Swap colours</span>
    </button>
    {#if fgSolid && bgSolid}
      <div class="rounded-lg border border-line p-5 grid gap-3" style:background-color={toHex(bgSolid)} style:color={toHex(fgSolid)}>
        <p class="text-[28px] font-bold leading-tight">Large heading text</p>
        <p class="text-[15px]">Normal body text at 15 px. The quick brown fox jumps over the lazy dog.</p>
        <span class="inline-flex w-fit items-center rounded-full border-2 px-4 py-1.5 text-sm font-medium" style:border-color={toHex(fgSolid)}>Outlined button</span>
      </div>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if fg && bg}
      <ResultCard tone="primary" label="Contrast ratio" value="{num(ratio, 2)}:1" sub={verdict} />
      <ul class="card divide-y divide-line">
        {#each checks as ch (ch.id)}
          <li class="flex items-center gap-3 px-4 py-2.5">
            <span class="flex-1 text-sm">{ch.label} <span class="text-fg-3">· {ch.need}:1</span></span>
            <span class="flex items-center gap-1 text-sm font-semibold {ch.pass ? 'text-success' : 'text-danger'}">
              <span class="text-[16px] flex">{@html ch.pass ? iCheck : iX}</span>{ch.pass ? 'Pass' : 'Fail'}
            </span>
          </li>
        {/each}
      </ul>
      <ResultCard size="sm" label="APCA (informational)" value="Lc {num(lc, 1)}" sub={apcaUse(lc)} copy={null} />
      <section class="card p-4 grid gap-3" aria-labelledby="fix-h">
        <h2 id="fix-h" class="text-sm font-semibold">Closest passing text colour</h2>
        <div class="grid grid-cols-2 gap-3">
          {#each fixes as f (f.label)}
            <div class="grid gap-2">
              <p class="text-[13px] text-fg-2">{f.label}</p>
              {#if f.c}
                {@const hex = toHex(f.c)}
                <div class="rounded-md border border-line px-3 py-2 font-mono text-sm" style:background-color={hex} style:color={textOn(f.c)}>{hex}</div>
                {#if f.c === fg}
                  <p class="text-sm text-fg-2">Your colour already passes.</p>
                {:else}
                  <button type="button" class="btn btn-secondary btn-sm" onclick={() => (s.fg = hex)} aria-label="Use {hex} for {f.label}">Use</button>
                {/if}
              {:else}
                <p class="text-sm text-fg-2">Not reachable on this background.</p>
              {/if}
            </div>
          {/each}
        </div>
      </section>
    {:else}
      <div class="card p-5 text-fg-2" role="status">Enter two colours to compare.</div>
    {/if}
  </div>
</div>
