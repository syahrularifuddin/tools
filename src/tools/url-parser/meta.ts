import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'url-parser',
  name: 'URL Parser',
  description: 'Split a URL into protocol, host, port, path, query parameters and fragment.',
  category: 'developer',
  keywords: ['url', 'uri', 'parse', 'host', 'query', 'path', 'port', 'fragment', 'link'],
  aliases: ['url splitter', 'url analyzer', 'urai url'],
  icon: 'link',
  related: ['query-string-parser', 'url-cleaner', 'query-string-builder', 'github-url-parser'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The address is read by your browser's own URL parser (the WHATWG URL Standard), the same rules it uses for links. That is why the host is lowercased, international domain names appear in their <code>xn--</code> form, and a port equal to the scheme's default (80 for http, 443 for https) is dropped.</p>
<p>Query values are shown decoded: <code>%20</code> and <code>+</code> become spaces. Repeated keys are listed once per occurrence. When the input has no scheme, <code>https://</code> is assumed.</p>
<p>The URL is only parsed as text. Nothing is opened or requested.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { URL: 'https://example.com:8080/a/b?x=1&y=two+words#top' },
  expect: ['8080', 'two words', '#top'],
};
