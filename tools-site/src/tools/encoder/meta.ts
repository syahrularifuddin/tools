import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'encoder',
  name: 'Encoder / Decoder',
  description: 'Encode and decode Base64, Base32, URL, HTML entities, hex, binary, Unicode escapes, Morse and more.',
  category: 'developer',
  keywords: ['encode', 'decode', 'base64', 'base32', 'url', 'html', 'hex', 'binary', 'octal', 'unicode', 'morse', 'rot13', 'json', 'escape'],
  aliases: ['encoder decoder', 'text converter', 'enkode dekode'],
  icon: 'arrow-left-right',
  related: ['base64', 'url-encoder', 'html-entities', 'hex-encoder', 'unicode-inspector'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Pick a format and a direction. Text is converted as you type, entirely in this tab. "Swap" moves the result into the input and flips the direction, so you can check a round trip.</p>
<p>Byte formats (Base64, Base32, hex, binary, octal) work on the UTF-8 bytes of the text, so <code>é</code> is two bytes and most emoji are four. Unicode escapes work on UTF-16 code units, and code points on whole characters. When decoded bytes are not valid UTF-8 the tool says so and offers them as a file.</p>
<p>Base64 and Base32 follow RFC 4648; URL encoding follows <code>encodeURIComponent</code>; Morse follows the ITU alphabet.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Format: 'hex', Input: 'Hi' }, expect: '48 69' };
