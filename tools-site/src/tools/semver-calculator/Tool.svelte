<script lang="ts">
  import TextField from '../../components/TextField.svelte';
  import Tabs from '../../components/Tabs.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import CopyButton from '../../components/CopyButton.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parse, explainInvalid, compare, diff, inc, format, releases, validPreid, parseRange, satisfies, maxSatisfying, showRange } from './logic';

  // The semver-parser preset passes tab="parse" and shows only that panel.
  let { slug, tab: fixedTab = '' }: { slug: string; tab?: string } = $props();

  const s = toolState(slug, {
    tab: fixedTab || 'compare', a: '1.4.2', b: '1.10.0', v: '1.4.2', preid: 'beta',
    range: '^1.2.0', list: '1.1.9\n1.2.0\n1.4.2\n1.9.0-rc.1\n2.0.0', pv: '2.1.0-rc.1+build.42',
  });
  const tab = $derived(fixedTab || s.tab);
  const err = (txt: string) => (parse(txt) ? '' : explainInvalid(txt));

  // compare
  const va = $derived(parse(s.a));
  const vb = $derived(parse(s.b));
  const cmp = $derived(va && vb ? compare(va, vb) : 0);
  const sign = $derived(cmp < 0 ? '<' : cmp > 0 ? '>' : '=');

  // bump
  const vv = $derived(parse(s.v));
  const preid = $derived(s.preid.trim());
  const preErr = $derived(validPreid(preid) ? '' : 'Letters, digits and hyphens only; no leading zeros in numbers.');
  const bumps = $derived(vv && !preErr ? releases.map((r) => ({ r, next: format(inc(vv, r, r.startsWith('pre') ? preid : '')) })) : []);

  // range
  const range = $derived(parseRange(s.range));
  const tested = $derived(s.list.split('\n').map((t) => t.trim()).filter(Boolean).map((t, i) => {
    const v = parse(t);
    return { i, t, v, ok: !!(v && range && satisfies(v, range)) };
  }));
  const best = $derived(range ? maxSatisfying(tested.flatMap((x) => (x.v ? [x.v] : [])), range) : null);

  // parse
  const pv = $derived(parse(s.pv));
</script>

<div class="grid gap-6">
  {#if !fixedTab}
    <Tabs id="semver" label="Task" bind:value={s.tab} options={[{ value: 'compare', label: 'Compare' }, { value: 'bump', label: 'Bump' }, { value: 'range', label: 'Range check' }, { value: 'parse', label: 'Parse' }]} />
  {/if}
  <div role={fixedTab ? undefined : 'tabpanel'} id={fixedTab ? undefined : 'semver-panel'} aria-labelledby={fixedTab ? undefined : `semver-${tab}`}
    class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
    {#if tab === 'compare'}
      <div class="card p-5 grid gap-4">
        <TextField label="Version A" bind:value={s.a} mono error={err(s.a)} />
        <TextField label="Version B" bind:value={s.b} mono error={err(s.b)} />
      </div>
      <div class="grid gap-4 min-w-0">
        {#if va && vb}
          <ResultCard tone="primary" label="Precedence" value="{format(va, true)} {sign} {format(vb, true)}"
            sub={cmp === 0 ? 'Same precedence (build metadata is ignored).' : `${cmp < 0 ? 'B' : 'A'} is newer. Highest part that differs: ${diff(va, vb)}.`} />
          <p class="text-[13px] text-fg-3">Compared by SemVer 2.0.0 rules: numbers first, then a pre-release ranks below its release, and pre-release parts compare one by one (numbers below text, numbers by value).</p>
        {:else}
          <div class="card p-5 text-fg-2" role="status">Enter two valid versions to compare them.</div>
        {/if}
      </div>
    {:else if tab === 'bump'}
      <div class="card p-5 grid gap-4">
        <TextField label="Current version" bind:value={s.v} mono error={err(s.v)} />
        <TextField label="Pre-release id" bind:value={s.preid} mono error={preErr} hint="Optional, e.g. alpha, beta, rc. Used by the pre… bumps." />
      </div>
      <div class="grid gap-4 min-w-0">
        {#if bumps.length}
          <ul class="card divide-y divide-line" aria-live="polite">
            {#each bumps as b (b.r)}
              <li class="flex items-center gap-3 px-4 py-2 min-h-12">
                <span class="w-24 shrink-0 text-sm text-fg-2">{b.r}</span>
                <span class="flex-1 min-w-0 font-mono text-sm font-medium break-all">{b.next}</span>
                <CopyButton text={b.next} iconOnly label="Copy {b.r} version" />
              </li>
            {/each}
          </ul>
          <p class="text-[13px] text-fg-3">Matches <code>npm version &lt;bump&gt;{preid ? ` --preid ${preid}` : ''}</code>. Build metadata is dropped on every bump.</p>
        {:else}
          <div class="card p-5 text-fg-2" role="status">Enter a valid version to see the next ones.</div>
        {/if}
      </div>
    {:else if tab === 'range'}
      <div class="card p-5 grid gap-4">
        <TextField label="Range" bind:value={s.range} mono error={range ? '' : 'Not a valid range. Examples: ^1.2.3, ~1.2, 1.x, >=1.2.7 <1.3.0, 1.2.3 - 2.3.4, ^1 || ^2'} />
        <TextField label="Versions to test" bind:value={s.list} rows={7} mono hint="One per line." />
      </div>
      <div class="grid gap-4 min-w-0">
        {#if range}
          <ResultCard tone="primary" label="Highest matching version" value={best ? format(best, true) : 'None match'} copy={best ? format(best, true) : null}
            sub="Means: {showRange(range)}" />
          {#if tested.length}
            <ul class="card divide-y divide-line">
              {#each tested as x (x.i)}
                <li class="flex items-center gap-3 px-4 py-2 min-h-11 text-sm">
                  <span class="flex-1 min-w-0 font-mono break-all">{x.t}</span>
                  {#if !x.v}<span class="text-warn">invalid</span>
                  {:else if x.ok}<span class="text-success font-medium">✓ matches</span>
                  {:else}<span class="text-fg-3">✗ no match</span>{/if}
                </li>
              {/each}
            </ul>
          {/if}
          <p class="text-[13px] text-fg-3">npm rule: a pre-release such as 1.9.0-rc.1 only matches when the range itself names a pre-release of 1.9.0.</p>
        {:else}
          <div class="card p-5 text-fg-2" role="status">Fix the range to test versions against it.</div>
        {/if}
      </div>
    {:else}
      <div class="card p-5 grid gap-4">
        <TextField label="Version" bind:value={s.pv} mono error={err(s.pv)} />
      </div>
      <div class="grid gap-4 min-w-0">
        {#if pv}
          <ResultCard tone="primary" label="Valid SemVer 2.0.0" value={format(pv, true)}
            sub={pv.pre.length ? 'Pre-release: ranks below ' + `${pv.major}.${pv.minor}.${pv.patch}` + '.' : pv.major === 0 ? 'Initial development (0.y.z): anything may change.' : 'Stable release.'} />
          <div class="grid grid-cols-3 gap-3">
            <ResultCard size="sm" label="Major" value={String(pv.major)} />
            <ResultCard size="sm" label="Minor" value={String(pv.minor)} />
            <ResultCard size="sm" label="Patch" value={String(pv.patch)} />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <ResultCard size="sm" label="Pre-release" value={pv.pre.length ? pv.pre.join('.') : '—'} copy={pv.pre.length ? pv.pre.join('.') : null}
              sub={pv.pre.length ? pv.pre.map((x) => (typeof x === 'number' ? `${x} (number)` : `${x} (text)`)).join(', ') : ''} />
            <ResultCard size="sm" label="Build metadata" value={pv.build.length ? pv.build.join('.') : '—'} copy={pv.build.length ? pv.build.join('.') : null}
              sub={pv.build.length ? 'Ignored when comparing.' : ''} />
          </div>
        {:else}
          <div class="card p-5 text-fg-2" role="status">{explainInvalid(s.pv)}</div>
        {/if}
      </div>
    {/if}
  </div>
</div>
