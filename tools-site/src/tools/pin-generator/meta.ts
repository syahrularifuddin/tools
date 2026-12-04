import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'pin-generator',
  name: 'PIN Generator',
  description: 'Random 4- to 12-digit PINs that skip easy patterns like 1234, 0000 and 1212.',
  category: 'security',
  keywords: ['pin', 'pin code', 'digits', 'random', 'passcode', 'atm', 'phone lock'],
  aliases: ['kode pin', 'pin acak', 'random pin'],
  icon: 'square-asterisk',
  engine: 'random-string',
  props: { mode: 'pin' },
  related: ['password-generator', 'passphrase-generator', 'random-number'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each digit is drawn with <code>crypto.getRandomValues</code> and rejection sampling, so all digits are equally likely.</p>
<p>With "Avoid easy PINs" on, a PIN is drawn again if it is all one digit (0000), a straight run up or down (1234, 9876), or the same half twice (1212, 123123). That removes 114 of the 10,000 four-digit PINs; the rest stay equally likely. Entropy is <code>log2</code> of the PINs that remain.</p>
<p>A PIN is short on purpose: it is safe only because the card or phone locks after a few wrong tries. The "3 tries" figure is the chance of guessing it before that happens.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Length: '6' }, expect: ['6 digits', '998,990'] };
