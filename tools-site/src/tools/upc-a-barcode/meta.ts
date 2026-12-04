import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'upc-a-barcode',
  name: 'UPC-A Barcode',
  description: 'Make a UPC-A barcode from 11 digits, or check the check digit of a 12-digit UPC.',
  category: 'qr',
  keywords: ['upc', 'upc-a', 'gtin', 'product', 'retail', 'check digit'],
  aliases: ['gtin-12', 'upc code'],
  icon: 'barcode',
  engine: 'barcode-generator',
  props: { format: 'UPC' },
  related: ['barcode-generator', 'ean-13-barcode'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>A UPC-A number is 11 data digits plus a check digit. Digits in odd positions (1st, 3rd… 11th) are multiplied by 3, even positions by 1, and summed; the check digit is <code>(10 − sum mod 10) mod 10</code>. For <code>03600029145</code> the sum is 58, so the full number is <code>036000291452</code>.</p>
<p>Enter 11 digits and the check digit is calculated; enter 12 and it is verified.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Barcode value': '03600029145' }, expect: '036000291452' };
