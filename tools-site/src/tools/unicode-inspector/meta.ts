import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'unicode-inspector',
  name: 'Unicode Inspector',
  description: 'See every character in text: code point, category, script, UTF-8 and UTF-16 bytes, grapheme clusters.',
  category: 'developer',
  keywords: ['unicode', 'code point', 'utf-8', 'utf-16', 'grapheme', 'emoji', 'invisible characters', 'zero width', 'character info'],
  aliases: ['character inspector', 'cek karakter', 'what character is this'],
  icon: 'search-code',
  related: ['ascii-table', 'unicode-converter', 'code-point-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Text is split into <strong>grapheme clusters</strong> (what a reader sees as one character) with <code>Intl.Segmenter</code>, then into <strong>code points</strong>. One grapheme can hold several code points: <code>👍🏽</code> is a thumbs-up plus a skin-tone modifier, a family emoji is joined with zero width joiners (U+200D), and a flag is two regional indicator letters.</p>
<p>For each code point you get its <code>U+</code> number, its general category and script (tested with Unicode property escapes such as <code>\\p{gc=Lu}</code>), and its encoding: UTF-8 bytes and UTF-16 code units. Characters above U+FFFF take two UTF-16 units (a surrogate pair), which is why JavaScript's <code>length</code> counts them twice.</p>
<p>Names are shown for ASCII and for the characters people usually go looking for: spaces, zero width and direction marks, variation selectors, skin tones, regional indicators and lone surrogates. The full Unicode name list is too large to ship in this page. A lone surrogate is invalid on its own, so UTF-8 encoders write U+FFFD (<code>EF BF BD</code>) in its place.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Text: 'a‍b' }, expect: ['Zero width joiner', 'E2 80 8D'] };
