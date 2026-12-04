import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'http-headers-reference',
  name: 'HTTP Headers Reference',
  description: 'Request and response headers explained, with examples for caching, CORS, security and content.',
  category: 'developer',
  keywords: ['http', 'headers', 'cors', 'cache-control', 'csp', 'security headers', 'request', 'response'],
  aliases: ['http headers', 'header list'],
  icon: 'list-tree',
  related: ['http-status', 'mime-lookup', 'curl-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Each entry says which side sends the header, what it does and gives a working example. Notes are written for this site from RFC 9110 (semantics), RFC 9111 (caching), the Fetch standard (CORS, fetch metadata) and the specs named in the entries.</p>
<p>Paste a whole header line such as <code>Cache-Control: no-store</code> and the search uses only its name. Header names are case-insensitive; HTTP/2 and HTTP/3 send them in lower case.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Header name or topic': 'Strict-Transport-Security: max-age=1' }, expect: ['only ever use HTTPS', 'includeSubDomains'] };
