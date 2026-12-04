import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'unix-timestamp',
  name: 'Current Unix Timestamp',
  description: 'The current Unix epoch time in seconds and milliseconds, live, with one-tap copy.',
  category: 'time',
  keywords: ['unix', 'epoch', 'now', 'current time', 'timestamp', 'seconds', 'milliseconds', 'posix'],
  aliases: ['epoch now', 'unix time now', 'timestamp sekarang'],
  icon: 'clock',
  featured: false,
  related: ['timestamp-converter', 'iso-8601-formatter', 'world-clock'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Unix time is the number of seconds since 1970-01-01 00:00:00 UTC, not counting leap seconds. It is the same everywhere on Earth at the same moment; only the local clock display depends on your time zone.</p>
<p>The value is read from your device clock (<code>Date.now()</code>) ten times a second, so it stays correct even if the tab was in the background. Seconds are rounded down. Pause freezes the display so you can copy a value.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['Pause', '+07:00'] };
