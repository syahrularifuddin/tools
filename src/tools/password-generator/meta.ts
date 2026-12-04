import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'password-generator',
  name: 'Password Generator',
  description: 'Strong random passwords with your choice of characters, plus entropy and time-to-guess.',
  category: 'security',
  keywords: ['password', 'generator', 'strong', 'random', 'secure', 'entropy', 'symbols'],
  aliases: ['kata sandi', 'buat password', 'password acak', 'pass generator'],
  icon: 'key-round',
  related: ['passphrase-generator', 'pin-generator', 'random-string', 'secret-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each character is drawn from the chosen sets with <code>crypto.getRandomValues</code> and rejection sampling, so every character is equally likely. If a draw misses one of the chosen kinds (say, no digit), the whole password is drawn again. That keeps every valid password equally likely.</p>
<p><strong>Entropy</strong> is <code>log2</code> of the number of passwords the generator can produce. Requiring every kind removes a few, so the exact count uses inclusion–exclusion: <code>Σ (−1)^|S| · (pool − size of the sets in S)^length</code> over every group <code>S</code> of sets left out.</p>
<p><strong>Strength</strong>: under 40 bits very weak, 40–59 weak, 60–79 fair, 80–99 strong, 100+ very strong. <strong>Time to guess</strong> assumes an attacker who has a fast password hash and tries 10 billion guesses a second; on average they search half the space, <code>2^(bits − 1) / 10^10</code> seconds.</p>
<p>The password exists only in this tab. It is not saved, and "Copy link with values" shares only the settings.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Length: '24' }, expect: ['24 characters', 'Very strong'] };
