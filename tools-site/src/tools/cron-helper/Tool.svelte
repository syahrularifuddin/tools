<script lang="ts">
  import { onMount } from 'svelte';
  import TextField from '../../components/TextField.svelte';
  import ResultCard from '../../components/ResultCard.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { locale } from '../../lib/num';
  import { parseCron, explain, nextRuns, PRESETS } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { expr: '0 9 * * 1-5', utc: false });

  const parsed = $derived(parseCron(s.expr));
  const cron = $derived(parsed.cron ?? null);
  const text = $derived(cron ? explain(cron) : '');

  // The clock starts after mount: prerendered HTML would otherwise show build-time runs.
  let now = $state<number | null>(null);
  onMount(() => {
    now = Date.now();
    const t = setInterval(() => (now = Date.now()), 15000);
    return () => clearInterval(t);
  });
  const runs = $derived(cron && now !== null ? nextRuns(cron, now, 10, s.utc) : []);
  const zone = $derived(s.utc ? 'UTC' : now !== null ? Intl.DateTimeFormat().resolvedOptions().timeZone : '');

  const fmt = $derived(new Intl.DateTimeFormat(locale(), {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    second: cron?.seconds ? '2-digit' : undefined, hourCycle: 'h23', timeZone: s.utc ? 'UTC' : undefined,
  }));
  function rel(ms: number): string {
    const sec = Math.round(ms / 1000);
    const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' });
    if (sec < 60) return rtf.format(sec, 'second');
    if (sec < 3600) return rtf.format(Math.round(sec / 60), 'minute');
    if (sec < 86400 * 2) return rtf.format(Math.round(sec / 3600), 'hour');
    return rtf.format(Math.round(sec / 86400), 'day');
  }

  const fields = $derived(cron ? [
    ...(cron.seconds ? [['Second', cron.seconds] as const] : []),
    ['Minute', cron.minute] as const, ['Hour', cron.hour] as const, ['Day of month', cron.dom] as const,
    ['Month', cron.month] as const, ['Day of week', cron.dow] as const,
  ] : []);
  const list = (v: number[]) => (v.length > 12 ? `${v.slice(0, 12).join(', ')}… (${v.length} values)` : v.join(', '));
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <TextField label="Cron expression" bind:value={s.expr} mono placeholder="*/5 * * * *"
      error={parsed.error ?? ''} hint="minute hour day-of-month month day-of-week; add a seconds field first for 6 fields. @daily and friends work too." />
    <div role="group" aria-label="Common schedules" class="flex flex-wrap gap-2">
      {#each PRESETS as p (p.expr)}
        <button type="button" class="chip" aria-pressed={s.expr.trim() === p.expr} onclick={() => (s.expr = p.expr)}>{p.label}</button>
      {/each}
    </div>
    {#if fields.length}
      <dl class="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm">
        {#each fields as [name, f] (name)}
          <dt class="text-fg-2">{name}</dt>
          <dd class="font-mono">{f.raw}</dd>
          <dd class="text-fg-3 tabular break-words">{f.star && f.items[0]?.kind === 'all' ? 'any' : list(f.values)}</dd>
        {/each}
      </dl>
    {/if}
  </div>

  <div class="grid gap-4 min-w-0">
    {#if cron}
      <ResultCard tone="primary" size="md" label="Schedule" value={text} />
      <div class="card p-5 grid gap-3">
        <div class="flex flex-wrap items-center justify-between gap-x-4">
          <h2 class="text-sm font-semibold">Next 10 runs{zone ? ` (${zone})` : ''}</h2>
          <Toggle label="Show in UTC" bind:checked={s.utc} />
        </div>
        {#if now === null}
          <p class="text-sm text-fg-2">Working out run times…</p>
        {:else if runs.length}
          <ol class="divide-y divide-line">
            {#each runs as d (d.getTime())}
              <li class="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
                <span class="tabular">{fmt.format(d)}</span>
                <span class="text-[13px] text-fg-3">{rel(d.getTime() - now)}</span>
              </li>
            {/each}
          </ol>
        {:else}
          <p class="text-sm text-fg-2" role="status">This schedule never runs in the next 8 years (for example 30 February).</p>
        {/if}
      </div>
    {:else}
      <div class="card p-5 text-fg-2" role="status">{parsed.error}</div>
    {/if}
  </div>
</div>
