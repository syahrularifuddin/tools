import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'browser-info',
  name: 'Browser Info',
  description: 'Your screen size, pixel ratio, viewport, languages, time zone and supported features, read locally.',
  category: 'developer',
  keywords: ['browser', 'screen resolution', 'viewport', 'device pixel ratio', 'dpr', 'time zone', 'features'],
  aliases: ['what is my screen resolution', 'my browser', 'info browser'],
  icon: 'monitor-smartphone',
  related: ['user-agent', 'viewport-units', 'keyboard-tester'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Everything is read on this page from standard browser properties: <code>screen</code>, <code>window.innerWidth</code>, <code>devicePixelRatio</code>, <code>navigator.languages</code>, <code>Intl.DateTimeFormat().resolvedOptions().timeZone</code> and media queries such as <code>(prefers-color-scheme: dark)</code>. Nothing is sent or stored.</p>
<p>Screen sizes are in CSS pixels; physical pixels are those times the device pixel ratio. The viewport updates as you resize the window. Memory is rounded down by the browser on purpose (and only Chromium reports it), so read it as "at least".</p>
<p>Feature checks only test that an API exists. A feature can exist and still need permission, a secure context or hardware support to work.</p>`;

export const e2e: ToolExtras['e2e'] = { expect: ['Asia/Jakarta', 'UTC+07:00', 'Device pixel ratio'] };
