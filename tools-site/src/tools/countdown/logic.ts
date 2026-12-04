export interface Left { passed: boolean; days: number; hours: number; minutes: number; seconds: number; totalSeconds: number }

/**
 * Time left until `target` (or elapsed since it, once passed), from two timestamps.
 * Whole seconds, rounded toward the event so 0 is shown exactly at the target.
 * Days are 24-hour blocks of real elapsed time.
 */
export function timeLeft(target: number, now: number): Left {
  const diff = target - now;
  const passed = diff <= 0;
  const total = passed ? Math.floor((now - target) / 1000) : Math.ceil(diff / 1000);
  return {
    passed, totalSeconds: total,
    days: Math.floor(total / 86400), hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60), seconds: total % 60,
  };
}
