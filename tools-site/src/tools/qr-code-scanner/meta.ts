import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'qr-code-scanner',
  name: 'QR Code Scanner',
  description: 'Read QR codes from your camera, an image file or a pasted screenshot. Nothing is uploaded.',
  category: 'qr',
  keywords: ['qr', 'scan', 'scanner', 'reader', 'decode', 'camera', 'wifi', 'vcard'],
  aliases: ['scan qr', 'qr reader', 'baca qr'],
  icon: 'scan-qr-code',
  related: ['qr-code-generator', 'wifi-qr-code', 'barcode-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The picture is decoded in this page. Where the browser has a built-in barcode detector that supports QR codes it is used; otherwise the image is drawn on a canvas and its pixels are decoded by jsQR, which locates the three finder squares, samples the module grid and corrects errors with Reed–Solomon codes.</p>
<p>The decoded text is then recognised by its prefix: <code>http(s)://</code> links, <code>WIFI:</code> networks, <code>BEGIN:VCARD</code> contacts, <code>mailto:</code>, <code>tel:</code>, <code>SMSTO:</code> and <code>geo:</code>. Links are never opened automatically; you see the full address first.</p>
<p>The camera starts only when you ask, and every camera track is stopped as soon as a code is found, when you press Stop, or when you leave the page.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Try a sample': 'wifi' }, expect: ['Wi-Fi network', 'HaloGuest', 'sunny-day-42'] };
