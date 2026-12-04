import { isoInZone } from '../date-difference/dates';

/** Everything the live clock shows for one instant. */
export function snapshot(nowMs: number, tz: string) {
  return {
    s: String(Math.floor(nowMs / 1000)),
    ms: String(Math.floor(nowMs)),
    isoUtc: new Date(nowMs).toISOString(),
    isoLocal: isoInZone(nowMs, tz, true),
  };
}
