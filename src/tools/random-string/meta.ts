import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'random-string',
  name: 'Random String Generator',
  description: 'Random strings from letters, digits, hex or your own alphabet, with entropy and collision odds.',
  category: 'security',
  keywords: ['random', 'string', 'characters', 'alphanumeric', 'token', 'code', 'id', 'alphabet'],
  aliases: ['teks acak', 'string acak', 'random text'],
  icon: 'text-cursor-input',
  related: ['password-generator', 'nanoid-generator', 'random-hex', 'uuid-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each character is drawn on its own from the chosen alphabet with <code>crypto.getRandomValues</code>. Random values that would favour some characters are thrown away and drawn again (rejection sampling), so every character is equally likely.</p>
<p><strong>Entropy</strong> is <code>length × log2(alphabet size)</code> bits: 16 characters from 62 give about 95 bits.</p>
<p><strong>Repeats</strong> follow the birthday problem: after about <code>√(2 · N · ln(1 / (1 − p)))</code> strings, where <code>N</code> is the number of possible strings, the chance that any two are equal reaches <code>p</code> (here 1%).</p>
<p>Strings are made in this tab only; they are not saved or put in shared links.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Length: '20', 'How many': '3' }, expect: ['3 strings · 20 characters each', '119.1 bits'] };
