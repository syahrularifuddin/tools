import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'url-encoder',
  name: 'URL Encoder',
  description: 'Percent-encode text for links and query strings, or encode a whole URL and keep its structure.',
  category: 'developer',
  keywords: ['url', 'encode', 'percent', 'encodeuricomponent', 'query', 'uri'],
  aliases: ['urlencode', 'percent encoding'],
  icon: 'link',
  engine: 'encoder',
  props: { codec: 'url' },
  related: ['url-decoder', 'query-string-builder', 'url-parser'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Characters outside <code>A–Z a–z 0–9 - _ . ! ~ * ' ( )</code> are written as their UTF-8 bytes in <code>%XX</code> form, so a space becomes <code>%20</code> and <code>é</code> becomes <code>%C3%A9</code> (like <code>encodeURIComponent</code>).</p>
<p>"Keep URL structure" also leaves <code>: / ? # &amp; = +</code> alone, for a complete address (like <code>encodeURI</code>).</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { Input: 'a b&c' }, expect: 'a%20b%26c' };
