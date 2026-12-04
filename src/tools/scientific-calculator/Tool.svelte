<script lang="ts">
  import { tick } from 'svelte';
  import Segmented from '../../components/Segmented.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { fmtSig, locale } from '../../lib/num';
  import { decimalSep } from '../statistics-calculator/logic';
  import { evaluate, openParens, type Angle } from './logic';

  let { slug }: { slug: string } = $props();
  const HISTORY = 20;
  const s = toolState(slug, { expr: '2π + sin(30)', angle: 'deg', ans: '0', history: [] as { e: string; r: string }[] });

  let el = $state<HTMLInputElement>();
  let caret: number | null = null; // where keypad input goes; null = end
  const dec = $derived(decimalSep(locale()));
  const r = $derived(evaluate(s.expr, { angle: s.angle as Angle, ans: Number(s.ans) || 0, dec }));
  const unclosed = $derived(openParens(s.expr));
  let tried = $state(false); // show errors loudly only after "=" was pressed

  const show = (v: number) => fmtSig(v, 12);
  const sync = () => { caret = el?.selectionStart ?? null; };

  async function insert(text: string) {
    tried = false;
    const a = Math.min(caret ?? s.expr.length, s.expr.length);
    const b = el && caret !== null && el.selectionEnd !== null ? Math.max(a, Math.min(el.selectionEnd, s.expr.length)) : a;
    s.expr = s.expr.slice(0, a) + text + s.expr.slice(b);
    caret = a + text.length;
    await tick();
    el?.setSelectionRange(caret, caret);
  }
  async function back() {
    const a = Math.min(caret ?? s.expr.length, s.expr.length);
    if (a === 0) return;
    s.expr = s.expr.slice(0, a - 1) + s.expr.slice(a);
    caret = a - 1;
    await tick();
    el?.setSelectionRange(caret, caret);
  }
  function clear() { s.expr = ''; caret = null; tried = false; }
  function equals() {
    tried = true;
    if (!('value' in r)) return;
    const out = String(r.value);
    s.history = [{ e: s.expr.trim(), r: out }, ...s.history].slice(0, HISTORY);
    s.ans = out;
    s.expr = out;
    caret = null;
    tried = false;
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); equals(); }
    else if (e.key === 'Escape') { e.preventDefault(); clear(); }
  }

  type K = { k: string; ins?: string; aria?: string; act?: () => void; tone?: 'op' | 'eq' | 'fn' };
  const keys: K[] = [
    { k: 'sin', ins: 'sin(', tone: 'fn' }, { k: 'cos', ins: 'cos(', tone: 'fn' }, { k: 'tan', ins: 'tan(', tone: 'fn' },
    { k: 'ln', ins: 'ln(', tone: 'fn' }, { k: 'log', ins: 'log(', aria: 'log, base 10', tone: 'fn' },
    { k: 'asin', ins: 'asin(', tone: 'fn' }, { k: 'acos', ins: 'acos(', tone: 'fn' }, { k: 'atan', ins: 'atan(', tone: 'fn' },
    { k: '√', ins: '√(', aria: 'square root', tone: 'fn' }, { k: 'e', ins: 'e', aria: 'e, Euler’s number', tone: 'fn' },
    { k: '(', ins: '(', aria: 'open parenthesis', tone: 'fn' }, { k: ')', ins: ')', aria: 'close parenthesis', tone: 'fn' },
    { k: 'xʸ', ins: '^', aria: 'xʸ, x to the power y', tone: 'fn' }, { k: 'n!', ins: '!', aria: 'n factorial', tone: 'fn' }, { k: '%', ins: '%', aria: 'percent', tone: 'fn' },
    { k: '7' }, { k: '8' }, { k: '9' }, { k: '÷', ins: '÷', aria: 'divide', tone: 'op' }, { k: '⌫', aria: 'backspace', act: back, tone: 'op' },
    { k: '4' }, { k: '5' }, { k: '6' }, { k: '×', ins: '×', aria: 'multiply', tone: 'op' }, { k: 'AC', aria: 'AC, clear all', act: clear, tone: 'op' },
    { k: '1' }, { k: '2' }, { k: '3' }, { k: '−', ins: '−', aria: 'minus', tone: 'op' }, { k: 'π', ins: 'π', aria: 'pi', tone: 'fn' },
    { k: '0' }, { k: '.', aria: 'decimal point', act: () => insert(dec) }, { k: 'Ans', ins: 'Ans', aria: 'Ans, previous answer', tone: 'fn' },
    { k: '+', ins: '+', aria: 'plus', tone: 'op' }, { k: '=', aria: 'equals', act: equals, tone: 'eq' },
  ];
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-start">
  <div class="card p-4 sm:p-5 grid gap-4">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <Segmented label="Angle unit" bind:value={s.angle} options={[{ value: 'deg', label: 'Degrees' }, { value: 'rad', label: 'Radians' }]} />
      <p class="text-[13px] text-fg-3"><span class="kbd">Enter</span> = · <span class="kbd">Esc</span> clear</p>
    </div>
    <div>
      <label class="label" for="calc-expr">Expression</label>
      <div class="relative">
        <input id="calc-expr" bind:this={el} bind:value={s.expr} class="input font-mono text-lg h-14" type="text" autocomplete="off"
          spellcheck="false" autocapitalize="off" aria-describedby="calc-preview" onkeydown={key} onkeyup={sync} onclick={sync}
          oninput={() => { tried = false; sync(); }} />
      </div>
      <p id="calc-preview" class="mt-1.5 min-h-5 text-[13px] font-mono break-words {tried && 'error' in r ? 'text-danger' : 'text-fg-3'}">
        {#if 'value' in r}{unclosed ? `${s.expr.trim()}${')'.repeat(unclosed)} ` : ''}= {show(r.value)}{:else if s.expr.trim()}{r.error}{/if}
      </p>
    </div>
    <div class="grid grid-cols-5 gap-1.5" role="group" aria-label="Keypad">
      {#each keys as b (b.k)}
        <button type="button" aria-label={b.aria}
          class="btn h-12 px-0 text-[15px] {b.tone === 'eq' ? 'btn-primary' : b.tone === 'op' ? 'btn-secondary' : 'btn-ghost'} {b.tone === 'fn' ? 'text-[14px]' : 'font-semibold'}"
          onclick={() => (b.act ? b.act() : insert(b.ins ?? b.k))}>{b.k}</button>
      {/each}
    </div>
  </div>

  <div class="grid gap-4 min-w-0">
    {#if 'value' in r}
      <ResultCard label="Result" value={show(r.value)} tone="primary" copy={String(r.value)} sub={s.angle === 'deg' ? 'Angles in degrees' : 'Angles in radians'} />
    {:else}
      <div class="card p-5 text-fg-2" role="status">{s.expr.trim() ? r.error : 'Type an expression or use the keypad.'}</div>
    {/if}
    <section class="card p-4 sm:p-5" aria-labelledby="hist-h">
      <div class="flex items-center justify-between gap-3 mb-2">
        <h2 id="hist-h" class="text-sm font-semibold">History</h2>
        {#if s.history.length}<button type="button" class="btn btn-ghost btn-sm" onclick={() => (s.history = [])}>Clear history</button>{/if}
      </div>
      {#if s.history.length}
        <ul class="grid gap-1 max-h-80 overflow-auto">
          {#each s.history as h, i (i)}
            <li>
              <button type="button" class="w-full text-left rounded-md px-2 py-1.5 hover:bg-subtle font-mono text-sm break-all"
                onclick={() => { s.expr = h.e; caret = null; }} title="Use this expression again">
                <span class="text-fg-2">{h.e}</span> <span class="text-fg-3">=</span> <span class="font-semibold">{show(Number(h.r))}</span>
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="text-sm text-fg-3">Press = or Enter to keep a result here.</p>
      {/if}
    </section>
  </div>
</div>
