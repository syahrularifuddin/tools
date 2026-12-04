import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'user-agent',
  name: 'User Agent Parser',
  description: 'See which browser, engine, OS and device a user agent string describes, or check your own.',
  category: 'developer',
  keywords: ['user agent', 'ua', 'browser', 'parser', 'os', 'device', 'bot'],
  aliases: ['what is my user agent', 'ua parser', 'user agent string'],
  icon: 'fingerprint',
  related: ['browser-info', 'http-headers-reference', 'keyboard-tester'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>On first load the box holds your own browser's user agent, read from <code>navigator.userAgent</code> on this page. Nothing is sent anywhere; paste any other string to parse it instead.</p>
<p>The parser is a set of patterns written for this site. Order matters: Edge, Opera and Samsung Internet also say "Chrome", and every browser says "Mozilla", so the more specific names are checked first.</p>
<p>User agents are less precise than they look. Chrome and Edge now report a frozen Android version and the model "K", Windows 11 says "Windows NT 10.0", Safari and other browsers freeze macOS at 10.15.7, and iPads ask for desktop sites with a Mac user agent. Where the browser supports client hints (<code>navigator.userAgentData</code>), the tool shows those too.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'User agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0' },
  expect: ['Firefox 121', 'Windows 10 or 11', 'Gecko 121.0'],
};
