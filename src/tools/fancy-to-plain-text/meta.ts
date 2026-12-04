import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'fancy-to-plain-text',
  name: 'Fancy Text to Plain Text',
  description: 'Turn bold, cursive, bubble, small caps or upside-down Unicode text back into normal letters.',
  category: 'text',
  keywords: ['plain text', 'remove font', 'unicode', 'normalize', 'unstyle', 'fancy', 'readable'],
  aliases: ['fancy to normal', 'remove fancy font', 'teks biasa'],
  icon: 'remove-formatting',
  engine: 'fancy-text-generator',
  props: { mode: 'plain' },
  related: ['fancy-text-generator', 'bold-text-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every styled character the Fancy Text Generator can make is looked up in a reverse table and replaced by its plain letter or digit. Strikethrough, underline, slash and overline marks are removed. If the text contains letters that only appear in flipped text (such as <code>ɐ</code>, <code>ǝ</code> or <code>ʇ</code>), it is flipped back and put in reading order.</p>
<p>Anything else then goes through Unicode NFKC normalisation, which folds other compatibility forms such as ligatures (<code>ﬁ</code>) and superscript digits into ordinary characters. Accented letters, other scripts and emoji are kept.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Fancy text': '𝐐𝐮𝐢𝐜𝐤 ⓕⓞⓧ' }, expect: 'Quick fox' };
