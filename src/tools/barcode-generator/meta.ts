import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'barcode-generator',
  name: 'Barcode Generator',
  description: 'Make Code 128, EAN-13, UPC-A, EAN-8 and Code 39 barcodes with check digits. Download PNG or SVG.',
  category: 'qr',
  keywords: ['barcode', 'code 128', 'ean', 'upc', 'code 39', 'check digit', 'label', 'png', 'svg'],
  aliases: ['buat barcode', 'barcode maker'],
  icon: 'barcode',
  related: ['ean-13-barcode', 'upc-a-barcode', 'qr-code-generator', 'qr-code-scanner'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>EAN-13, UPC-A and EAN-8 end in a GS1 check digit. Starting from the rightmost data digit, the digits are multiplied by 3, 1, 3, 1… and summed; the check digit is the amount that brings the sum up to the next multiple of 10: <code>(10 − sum mod 10) mod 10</code>. For <code>400638133393</code> the sum is 89, so the check digit is 1.</p>
<p>Code 128 encodes any ASCII character and switches code sets automatically to stay short. Code 39 encodes uppercase letters, digits and <code>- . $ / + %</code> and space, with no check digit.</p>
<p>The barcode is drawn as SVG in this page; the PNG is drawn on a canvas at three times the size. Both are saved straight from your browser.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Format: 'EAN13', 'Barcode value': '590123412345' }, expect: '5901234123457' };
