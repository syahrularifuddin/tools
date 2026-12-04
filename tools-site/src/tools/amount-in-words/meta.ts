import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'amount-in-words',
  name: 'Amount in Words',
  description: 'Write a money amount in words for cheques and invoices, in English or Indonesian terbilang.',
  category: 'finance',
  keywords: ['amount in words', 'cheque', 'check', 'invoice', 'money to words', 'rupiah', 'dollars'],
  aliases: ['terbilang rupiah', 'terbilang', 'kuitansi', 'angka ke huruf rupiah'],
  icon: 'banknote',
  engine: 'number-to-words',
  props: { money: true },
  related: ['number-to-words', 'vat-calculator', 'split-bill'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The amount is rounded half-up to the currency's smallest unit (cents, pence) using exact digit arithmetic, then the whole part and the cents are written separately: "one thousand two hundred thirty-four dollars and fifty cents". Yen has no minor unit.</p>
<p>Rupiah is written in whole rupiah by default, as on Indonesian receipts and cheques ("seribu dua ratus tiga puluh empat rupiah"); choose "With sen" to keep two decimals. Indonesian uses the terbilang rules: seratus, seribu, but satu juta, satu miliar. Use Sentence case or Title Case for a ready-to-paste line.</p>
<p>The currency starts at your Settings currency.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { Amount: '1234.5', Currency: 'USD' },
  expect: 'one thousand two hundred thirty-four dollars and fifty cents',
};
