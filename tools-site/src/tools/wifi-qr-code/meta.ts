import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'wifi-qr-code',
  name: 'Wi-Fi QR Code',
  description: 'Let guests join your Wi-Fi by scanning a code instead of typing the password.',
  category: 'qr',
  keywords: ['wifi', 'wi-fi', 'wlan', 'password', 'guest', 'network', 'ssid'],
  aliases: ['qr wifi'],
  icon: 'wifi',
  engine: 'qr-code-generator',
  props: { mode: 'wifi' },
  related: ['qr-code-generator', 'vcard-qr-code', 'qr-code-scanner'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Phones recognise the format <code>WIFI:T:&lt;security&gt;;S:&lt;name&gt;;P:&lt;password&gt;;H:&lt;hidden&gt;;;</code>. Special characters (<code>\\ ; , : "</code>) in the name or password are escaped with a backslash so they survive scanning.</p>
<p>The password is placed only inside the code. It is not stored or sent anywhere.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Network name (SSID)': 'Guest', Password: 'secret123' }, expect: 'modules' };
