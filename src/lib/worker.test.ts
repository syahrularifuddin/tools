import { describe, it, expect, vi, afterEach } from 'vitest';
import { latestWorker } from './worker';

// A fake worker that answers only when the test says so.
class Fake {
  static made: Fake[] = [];
  sent: unknown[] = [];
  dead = false;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { message: string }) => void) | null = null;
  constructor() { Fake.made.push(this); }
  postMessage(m: unknown) { this.sent.push(m); }
  terminate() { this.dead = true; }
  reply(value: unknown) { this.onmessage?.({ data: { ok: true, value } }); }
}
const make = () => new Fake() as unknown as Worker;

afterEach(() => { Fake.made = []; vi.useRealTimers(); });

describe('latestWorker', () => {
  it('keeps one worker, finishes the running job and sends only the newest waiting one', async () => {
    const run = latestWorker<number, number>(make);
    const a = run(1), b = run(2), c = run(3);
    await expect(b).rejects.toThrow('superseded');
    const w = Fake.made[0];
    expect(w.sent).toEqual([1]);
    w.reply(10);
    await expect(a).resolves.toBe(10);
    expect(w.sent).toEqual([1, 3]);
    w.reply(30);
    await expect(c).resolves.toBe(30);
    expect(Fake.made.length).toBe(1);
    expect(w.dead).toBe(false);
  });

  it('terminates a job that runs too long while a newer request waits', async () => {
    vi.useFakeTimers();
    const run = latestWorker<string | null, string | null>(make);
    const stuck = run('slow');
    stuck.catch(() => {});
    vi.advanceTimersByTime(1500);
    const cancel = run(null);
    await vi.advanceTimersByTimeAsync(0);
    await expect(stuck).rejects.toThrow('superseded');
    expect(Fake.made[0].dead).toBe(true);
    expect(Fake.made[1].sent).toEqual([null]);
    Fake.made[1].reply(null);
    await expect(cancel).resolves.toBeNull();
  });
});
