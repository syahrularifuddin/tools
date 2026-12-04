import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'morse-code',
  name: 'Morse Code Translator',
  description: 'Translate text to Morse code and back, and play it as sound at your chosen speed.',
  category: 'developer',
  keywords: ['morse', 'telegraph', 'dots', 'dashes', 'sos', 'cw'],
  aliases: ['kode morse', 'morse translator'],
  icon: 'radio',
  engine: 'encoder',
  props: { codec: 'morse' },
  related: ['rot13', 'binary-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Letters, digits and common punctuation use the international (ITU) code. Letters are separated by a space and words by <code>/</code>; characters with no Morse code are skipped and listed.</p>
<p>Playback is a 600 Hz tone. At <em>w</em> words per minute a dot lasts 1.2 / <em>w</em> seconds; a dash is 3 dots, the gap inside a letter 1 dot, between letters 3 and between words 7.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'SOS' }, expect: '... --- ...' };
