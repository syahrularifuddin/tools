import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'vcard-qr-code',
  name: 'Contact (vCard) QR Code',
  description: 'Share your contact details as a QR code that phones can save in one tap.',
  category: 'qr',
  keywords: ['vcard', 'contact', 'business card', 'phone', 'email'],
  aliases: ['qr kontak', 'business card qr'],
  icon: 'contact',
  engine: 'qr-code-generator',
  props: { mode: 'vcard' },
  related: ['qr-code-generator', 'wifi-qr-code', 'qr-code-scanner'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The fields are written as a vCard 3.0 record (<code>BEGIN:VCARD</code> … <code>END:VCARD</code>) with commas, semicolons, backslashes and line breaks escaped, then encoded as a QR code. Empty fields are left out to keep the code small.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'First name': 'Budi' }, expect: 'modules' };
