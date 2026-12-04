import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'passphrase-generator',
  name: 'Passphrase Generator',
  description: 'Memorable random passphrases from a 2,488-word list, with entropy and time-to-guess.',
  category: 'security',
  keywords: ['passphrase', 'password', 'words', 'diceware', 'memorable', 'random', 'xkcd'],
  aliases: ['frasa sandi', 'word password', 'memorable password'],
  icon: 'book-key',
  related: ['password-generator', 'pin-generator', 'secret-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each word is picked uniformly from a list of 2,488 common English words written for this site (all lowercase, 3 to 9 letters, no duplicates), using <code>crypto.getRandomValues</code> with rejection sampling.</p>
<p><strong>Entropy</strong> is <code>words × log2(2488)</code>, about 11.3 bits a word: 6 words give about 68 bits. "Add a digit" puts one random digit after one random word, adding <code>log2(10 × words)</code> bits. Capitalising adds nothing, because it is always applied; it is there for sites that demand a capital letter.</p>
<p>The strength scale and time to guess assume the attacker knows the word list and the settings, and tries 10 billion guesses a second. A passphrase is safe because of the random choice of words, not because the words are secret.</p>
<p>The passphrase exists only in this tab; "Copy link with values" shares only the settings.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Words: '7' }, expect: ['7 words', '79 bits'] };
