import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'keyboard-tester',
  name: 'Keyboard Tester',
  description: 'Press keys to see event.key, code, keyCode, location and modifiers, and check every key works.',
  category: 'developer',
  keywords: ['keyboard', 'key', 'keycode', 'event.key', 'event.code', 'keydown', 'test'],
  aliases: ['keycode finder', 'tes keyboard', 'key event viewer'],
  icon: 'keyboard',
  related: ['browser-info', 'user-agent'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every key press is read from the browser's <code>keydown</code> and <code>keyup</code> events on this page and shown, never stored or sent. Click the capture area first so keys such as Space and the arrows do not scroll the page; Tab still moves focus out.</p>
<p><code>event.key</code> is the character or name the key produces with the current layout and modifiers. <code>event.code</code> is the physical key position, named after the US layout, so it stays the same on AZERTY or Dvorak. <code>keyCode</code> is the legacy number, kept for old code. Location tells left and right modifiers and the numeric keypad apart.</p>
<p>Keys you have pressed stay highlighted on the on-screen keyboard, which makes it easy to spot a dead key. Clicking an on-screen key shows the codes that key normally sends. Some keys never reach web pages (Fn, and shortcuts the system keeps for itself).</p>`;

export const e2e: ToolExtras['e2e'] = { click: ['A'], expect: ['KeyA', '65', 'On-screen key'] };
