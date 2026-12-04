import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'cron-helper',
  name: 'Cron Expression Helper',
  description: 'Explain a cron schedule in plain English, check it, and see the next 10 run times in your time zone.',
  category: 'developer',
  keywords: ['cron', 'crontab', 'schedule', 'cron expression', 'next run', 'job', 'quartz'],
  aliases: ['crontab guru', 'cron parser', 'jadwal cron'],
  icon: 'calendar-clock',
  related: ['unix-timestamp', 'time-zone-converter', 'regex-tester'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A cron expression has five fields: <code>minute hour day-of-month month day-of-week</code>. A sixth field in front adds seconds (as in node-cron and Spring). Each field takes <code>*</code> (any), a number, a list <code>1,15</code>, a range <code>1-5</code> or a step <code>*/15</code> or <code>9-17/2</code>. Months and weekdays also take names (<code>JAN</code>, <code>MON</code>); 0 and 7 both mean Sunday. <code>@hourly</code>, <code>@daily</code>, <code>@weekly</code>, <code>@monthly</code> and <code>@yearly</code> are shortcuts.</p>
<p>Days follow classic (Vixie) cron: if both day-of-month and day-of-week are restricted, a day runs when <strong>either</strong> matches, so <code>0 0 13 * 5</code> runs on every 13th and on every Friday. If either field starts with <code>*</code>, both must match.</p>
<p>Run times are found by walking forward day by day (up to 8 years, enough to reach the next 29 February) in your browser's time zone, or in UTC. On the night clocks spring forward, a time that doesn't exist (such as 02:30) is skipped; when clocks fall back, a repeated time is listed once. Real schedulers differ on these two cases. Quartz-only symbols <code>L</code>, <code>W</code> and <code>#</code> are not supported.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Cron expression': '*/15 9-17 * * *' }, expect: ['Every 15 minutes, between 09:00 and 17:59.', 'Next 10 runs'] };
