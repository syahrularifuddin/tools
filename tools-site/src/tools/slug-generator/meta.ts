import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'slug-generator',
  name: 'Slug Generator',
  description: 'Make clean URL slugs from titles: accents transliterated, symbols removed, length capped.',
  category: 'text',
  keywords: ['slug', 'url', 'permalink', 'seo', 'transliterate'],
  aliases: ['url slug', 'permalink generator', 'slugify'],
  icon: 'link',
  related: ['kebab-case', 'case-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The title is cut into words at anything that is not a letter or digit. With transliteration on, accents are removed through Unicode decomposition (é → e, ñ → n) and a few letters are spelled out (ß → ss, æ → ae, ø → o, ł → l); letters from other scripts are dropped, so a title in Cyrillic or Chinese may leave little behind (switch it off to keep them). Apostrophes vanish without a gap (<code>don't</code> → <code>dont</code>) and <code>&amp;</code> can become "and".</p>
<p>Words are joined with the separator you choose. A maximum length cuts at the last separator inside the limit so words are never chopped, unless a single word is longer than the limit. Each line of input makes its own slug.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Title or text': 'Ünïcode & Emoji Tips 2026' }, expect: 'unicode-and-emoji-tips-2026' };
