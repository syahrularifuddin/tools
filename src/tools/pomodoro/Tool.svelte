<script lang="ts">
  import { onMount } from 'svelte';
  import NumberInput from '../../components/NumberInput.svelte';
  import Toggle from '../../components/Toggle.svelte';
  import { toolState } from '../../lib/tool-state.svelte';
  import { parseNum } from '../../lib/num';
  import { iPlay, iPause, iRefresh } from '../../lib/icons';
  import { formatCountdown, remaining } from '../countdown-timer/logic';
  import { keepAwake, chime, audio } from '../countdown-timer/device';
  import { nextPhase, roundInSet, catchUp, phaseName, type Phase } from './logic';

  let { slug }: { slug: string } = $props();
  const s = toolState(slug, { focus: '25', short: '5', long: '15', rounds: '4', auto: false, sound: true }, () => reset());

  const mins = (v: string) => parseNum(v);
  const okMin = (v: string) => mins(v) >= 1 && mins(v) <= 180;
  const valid = $derived(okMin(s.focus) && okMin(s.short) && okMin(s.long) && parseNum(s.rounds) >= 1 && parseNum(s.rounds) <= 12);
  const rounds = $derived(Math.max(1, Math.min(12, Math.round(parseNum(s.rounds)) || 4)));
  const lengthMs = (p: Phase) => Math.round(Math.min(180, Math.max(1, mins(s[p]) || 1)) * 60000);

  type Status = 'idle' | 'running' | 'paused';
  let status = $state<Status>('idle');
  let phase = $state<Phase>('focus');
  let done = $state(0); // focus rounds completed
  let endAt = $state(0);
  let left = $state(0);
  let now = $state(0);
  let fresh = $state(true); // the current phase hasn't started yet

  const shownMs = $derived(status === 'running' ? remaining(endAt, now) : status === 'paused' || !fresh ? left : lengthMs(phase));
  const progress = $derived(fresh && status === 'idle' ? 0 : 1 - shownMs / lengthMs(phase));

  let ctx: AudioContext | null = null;
  let cancelChime: (() => void) | null = null;
  function arm() {
    cancelChime?.();
    cancelChime = null;
    if (!ctx || !s.sound || status !== 'running') return;
    // Focus ending: three high beeps. Break ending: two lower ones.
    cancelChime = chime(ctx, (endAt - Date.now()) / 1000, phase === 'focus' ? { freq: 880, count: 3, groups: 2 } : { freq: 587, count: 2, groups: 2 });
  }
  function disarm() { cancelChime?.(); cancelChime = null; }

  async function start() {
    if (status === 'running' || (fresh && !valid)) return;
    now = Date.now();
    endAt = now + (fresh ? lengthMs(phase) : left);
    fresh = false;
    status = 'running';
    ctx = await audio(ctx);
    arm();
  }
  function pause() {
    if (status !== 'running') return;
    left = remaining(endAt, Date.now());
    status = 'paused';
    disarm();
  }
  function reset() {
    status = 'idle';
    phase = 'focus';
    done = 0;
    fresh = true;
    disarm();
  }
  /** Move to the next phase now (Skip), without a sound. */
  function skip() {
    disarm();
    ({ phase, done } = nextPhase(phase, done, rounds));
    fresh = true;
    if (status === 'running') { status = 'idle'; start(); } else status = 'idle';
  }

  $effect(() => {
    if (status !== 'running') return;
    const tick = () => {
      now = Date.now();
      if (now < endAt) return;
      if (s.auto) {
        const r = catchUp(phase, done, endAt, now, rounds, lengthMs);
        phase = r.phase; done = r.done; endAt = r.endAt;
        arm();
      } else {
        ({ phase, done } = nextPhase(phase, done, rounds));
        fresh = true;
        status = 'idle';
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  });
  $effect(() => { if (status === 'running') return keepAwake(); });
  $effect(() => { const on = s.sound; if (status === 'running') { if (on) arm(); else disarm(); } });

  let baseTitle = '';
  $effect(() => {
    if (status !== 'running') { if (baseTitle) document.title = baseTitle; return; }
    baseTitle ||= document.title;
    document.title = `${formatCountdown(shownMs)} ${phaseName[phase]} · ${baseTitle}`;
  });

  onMount(() => {
    const hide = () => disarm();
    const show = (e: PageTransitionEvent) => { if (e.persisted) arm(); };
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
      <NumberInput label="Focus" bind:value={s.focus} suffix="min" min={1} max={180} />
      <NumberInput label="Short break" bind:value={s.short} suffix="min" min={1} max={180} />
      <NumberInput label="Long break" bind:value={s.long} suffix="min" min={1} max={180} />
    </div>
    <NumberInput label="Focus rounds before a long break" bind:value={s.rounds} min={1} max={12} integer />
    <Toggle label="Start the next phase automatically" bind:checked={s.auto} />
    <Toggle label="Sound at the end of each phase" bind:checked={s.sound} />
  </div>

  <div class="card p-5 sm:p-8 grid gap-5 text-center bg-tint border-primary/20">
    <div>
      <p class="text-sm font-semibold {phase === 'focus' ? 'text-primary' : 'text-success'}" aria-live="polite">{phaseName[phase]}{status === 'paused' ? ' (paused)' : ''}</p>
      <p class="text-[13px] text-fg-2">Round {roundInSet(phase, done, rounds)} of {rounds} · {done} focus {done === 1 ? 'round' : 'rounds'} done</p>
    </div>
    <div role="timer" aria-label="Time left in this phase" class="font-bold tabular tracking-tight leading-none text-primary text-[clamp(2.75rem,13vw,5.5rem)]">{formatCountdown(shownMs)}</div>
    <div class="h-2 rounded-full bg-surface overflow-hidden" aria-hidden="true">
      <div class="h-full {phase === 'focus' ? 'bg-primary' : 'bg-success'}" style:width="{Math.max(0, Math.min(1, progress)) * 100}%"></div>
    </div>
    <div class="grid grid-cols-3 gap-2 max-w-md w-full mx-auto">
      <button type="button" class="btn btn-ghost" onclick={reset} disabled={status === 'idle' && fresh && done === 0 && phase === 'focus'}><span class="text-[18px] flex">{@html iRefresh}</span>Reset timer</button>
      {#if status === 'running'}
        <button type="button" class="btn btn-primary" onclick={pause}><span class="text-[18px] flex">{@html iPause}</span>Pause</button>
      {:else}
        <button type="button" class="btn btn-primary" onclick={start} disabled={fresh && !valid}><span class="text-[18px] flex">{@html iPlay}</span>{status === 'paused' ? 'Resume' : 'Start'}</button>
      {/if}
      <button type="button" class="btn btn-ghost" onclick={skip}>Skip</button>
    </div>
  </div>
</div>
