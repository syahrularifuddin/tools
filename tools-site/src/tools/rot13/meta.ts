import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'rot13',
  name: 'ROT13',
  description: 'Shift every letter 13 places. Running it twice gives back the original text.',
  category: 'developer',
  keywords: ['rot13', 'caesar', 'cipher', 'spoiler', 'rotate'],
  aliases: ['rot-13', 'caesar cipher'],
  icon: 'rotate-cw',
  engine: 'encoder',
  props: { codec: 'rot13' },
  related: ['morse-code', 'base64'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each Latin letter A–Z is replaced by the letter 13 places later, wrapping round (A ↔ N, B ↔ O…). Because the alphabet has 26 letters, the same operation decodes. Digits, accents and emoji are left alone. It hides spoilers; it is not encryption.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'Hello' }, expect: 'Uryyb' };
