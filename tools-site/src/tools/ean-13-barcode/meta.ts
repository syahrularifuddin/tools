import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'ean-13-barcode',
  name: 'EAN-13 Barcode',
  description: 'Make an EAN-13 product barcode from 12 digits, or check the check digit of a 13-digit number.',
  category: 'qr',
  keywords: ['ean', 'ean-13', 'ean13', 'gtin', 'product', 'retail', 'check digit'],
  aliases: ['barcode produk', 'gtin-13'],
  icon: 'barcode',
  engine: 'barcode-generator',
  props: { format: 'EAN13' },
  related: ['barcode-generator', 'upc-a-barcode'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>An EAN-13 number is 12 data digits plus a check digit. Starting from the rightmost data digit, the digits are weighted 3, 1, 3, 1… and summed; the check digit is <code>(10 − sum mod 10) mod 10</code>. For <code>400638133393</code> the weighted sum is 89, so the full number is <code>4006381333931</code>.</p>
<p>Enter 12 digits and the check digit is calculated; enter 13 and it is verified. The first digits are the GS1 country/company prefix, which you get from your local GS1 office.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Barcode value': '400638133393' }, expect: '4006381333931' };
