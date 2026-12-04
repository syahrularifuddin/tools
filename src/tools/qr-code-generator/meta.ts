import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'qr-code-generator',
  name: 'QR Code Generator',
  description: 'Make QR codes for links, text, Wi-Fi, contacts, email, phone and SMS. Download PNG or SVG.',
  category: 'qr',
  keywords: ['qr', 'qrcode', 'link', 'url', 'png', 'svg', 'wifi', 'vcard'],
  aliases: ['buat qr', 'qr maker'],
  icon: 'qr-code',
  featured: true,
  related: ['wifi-qr-code', 'vcard-qr-code', 'qr-code-scanner', 'barcode-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Your content is turned into the text a phone expects (for example <code>WIFI:T:WPA;S:name;P:password;;</code> for Wi-Fi or a vCard 3.0 block for contacts), then encoded as a QR code in byte mode with UTF-8.</p>
<p>Error correction adds redundancy so a code still scans when part of it is dirty or covered: L recovers about 7 %, M 15 %, Q 25 %, H 30 %. Higher levels make denser codes.</p>
<p>The PNG is drawn on a canvas in this page and the SVG is written as text. Both are saved straight from your browser.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Link: 'example.org' }, expect: 'modules' };
