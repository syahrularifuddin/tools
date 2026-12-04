<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iPlay, iPause, iRefresh } from '../../lib/icons';
  import { formatCountdown, durationMs, remaining } from './logic';
  import { keepAwake, chime, audio } from './device';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { h: '0', m: '5', s: '0', sound: true }, () => reset());

  const dur = $derived(durationMs(parseNum(s.h || '0'), parseNum(s.m || '0'), parseNum(s.s || '0')));

  type Status = 'idle' | 'running' | 'paused' | 'done';
  let status = $state<Status>('idle');
  let total = $state(0); // length of the current run
  let endAt = $state(0);
  let left = $state(0); // while paused
  let now = $state(0);

  const shownMs = $derived(status === 'running' ? remaining(endAt, now) : status === 'paused' ? left : status === 'done' ? 0 : dur.ms);
  const progress = $derived(status === 'idle' || !total ? 0 : 1 - shownMs / total);
  const timeFmt = (t: number) => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(t);

  let ctx: AudioContext | null = null;
  let cancelAlarm: (() => void) | null = null;
  let alarmAt = 0; // ctx time the alarm is booked for

  function armAlarm() {
    cancelAlarm?.();
    cancelAlarm = null;
    if (!ctx || !s.sound || status !== 'running') return;
    const delay = (endAt - Date.now()) / 1000;
    alarmAt = ctx.currentTime + delay;
    cancelAlarm = chime(ctx, delay);
  }
  function disarm() { cancelAlarm?.(); cancelAlarm = null; }

  async function start() {
    if (status === 'running') return;
    const ms = status === 'paused' ? left : dur.ms;
    if (!ms) return;
    if (status !== 'paused') total = ms;
    now = Date.now();
    endAt = now + ms;
    status = 'running';
    ctx = await audio(ctx); // inside the click: allowed to make sound later
    armAlarm();
  }
  function pause() {
    if (status !== 'running') return;
    left = remaining(endAt, Date.now());
    status = 'paused';
    disarm();
  }
  function reset() {
    status = 'idle';
    disarm();
  }
  function preset(min: number) {
    s.h = '0'; s.m = String(min); s.s = '0';
    reset();
  }

  // Tick: the remaining time is always endAt − now, so a throttled tab is never behind.
  $effect(() => {
    if (status !== 'running') return;
    const tick = () => {
      now = Date.now();
      if (now < endAt) return;
      status = 'done';
      // If the audio clock was paused (laptop asleep), the booked alarm is still in the future: ring now.
      if (ctx && s.sound && alarmAt > ctx.currentTime + 0.5) { disarm(); cancelAlarm = chime(ctx, 0); }
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  });
  $effect(() => { if (status === 'running') return keepAwake(); });
  $effect(() => { const on = s.sound; if (status === 'running') { if (on) armAlarm(); else disarm(); } });

  // Tab title shows the time left while running, and "Time's up" at the end.
  let baseTitle = '';
  $effect(() => {
    if (status === 'idle' || status === 'paused') { if (baseTitle) document.title = baseTitle; return; }
    baseTitle ||= document.title;
    document.title = status === 'done' ? `Time's up · ${baseTitle}` : `${formatCountdown(shownMs)} · ${baseTitle}`;
  });

  onMount(() => {
    const hide = () => disarm();
    const show = (e: PageTransitionEvent) => { if (e.persisted) armAlarm(); };
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', show);
    return () => {
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', show);
      disarm();
      ctx?.close();
      if (baseTitle) document.title = baseTitle;
    };
  });
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
  <div class="card p-5 grid gap-4">
    <div class="grid grid-cols-3 gap-3">
      <NumberInput label="Hours" bind:value={s.h} min={0} integer allowEmpty />
      <NumberInput label="Minutes" bind:value={s.m} min={0} integer allowEmpty />
      <NumberInput label="Seconds" bind:value={s.s} min={0} integer allowEmpty />
    </div>
    {#if dur.error}<p class="hint-error -mt-2" role="status">{dur.error}</p>{/if}
    <div role="group" aria-label="Quick presets" class="flex flex-wrap gap-2">
      {#each [1, 5, 10, 25] as m (m)}
        <button type="button" class="chip" onclick={() => preset(m)}>{m} min</button>
      {/each}
    </div>
    <Toggle label="Alarm sound" bind:checked={s.sound} hint="Short beeps at the end, at a capped volume." />
  </div>

  <div class="card p-5 sm:p-8 grid gap-5 text-center {status === 'done' ? 'bg-warn-soft border-warn/40' : 'bg-tint border-primary/20'}">
    <div role="timer" aria-label="Time left" class="font-bold tabular tracking-tight leading-none text-[clamp(2.75rem,13vw,5.5rem)] {status === 'done' ? '' : 'text-primary'}">{formatCountdown(shownMs)}</div>
    <div class="h-2 rounded-full bg-surface overflow-hidden" aria-hidden="true">
      <div class="h-full bg-primary" style:width="{progress * 100}%"></div>
    </div>
    <p class="text-sm text-fg-2 min-h-5" aria-live="polite">
      {#if status === 'running'}Ends at {timeFmt(endAt)}
      {:else if status === 'paused'}Paused
      {:else if status === 'done'}<strong class="text-fg">Time's up!</strong>
      {:else}Ready{/if}
    </p>
    <div class="grid grid-cols-2 gap-2 max-w-sm w-full mx-auto">
      {#if status === 'running'}
        <button type="button" class="btn btn-primary" onclick={pause}><span class="text-[18px] flex">{@html iPause}</span>Pause</button>
      {:else}
        <button type="button" class="btn btn-primary" onclick={status === 'done' ? () => { reset(); start(); } : start} disabled={status !== 'paused' && !!dur.error}>
          <span class="text-[18px] flex">{@html iPlay}</span>{status === 'paused' ? 'Resume' : status === 'done' ? 'Restart' : 'Start'}
        </button>
      {/if}
      <button type="button" class="btn btn-ghost" onclick={reset} disabled={status === 'idle'}><span class="text-[18px] flex">{@html iRefresh}</span>Reset timer</button>
    </div>
  </div>
</div>
