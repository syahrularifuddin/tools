import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'url-decoder',
  name: 'URL Decoder',
  description: 'Decode percent-encoded URLs and query strings back to readable text.',
  category: 'developer',
  keywords: ['url', 'decode', 'percent', 'decodeuricomponent', 'unescape'],
  aliases: ['urldecode'],
  icon: 'unlink',
  engine: 'encoder',
  props: { codec: 'url', dir: 'decode' },
  related: ['url-encoder', 'query-string-parser', 'url-parser'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Every <code>%XX</code> sequence is read as a byte and the bytes are decoded as UTF-8. With "Treat + as a space" on, <code>+</code> becomes a space first, as in HTML form data.</p>
<p>A <code>%</code> not followed by two hex digits, or bytes that are not valid UTF-8, are reported instead of guessed.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'caf%C3%A9+au+lait' }, expect: 'café au lait' };
