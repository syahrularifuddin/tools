import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'http-status',
  name: 'HTTP Status Codes',
  description: 'Every HTTP status code with what it means and when to use it, searchable by number or words.',
  category: 'developer',
  keywords: ['http', 'status', 'code', 'response', '404', '500', 'redirect', 'error'],
  aliases: ['http status codes', 'kode status http', 'response codes'],
  icon: 'server-cog',
  related: ['http-headers-reference', 'mime-lookup', 'curl-converter'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The list covers the codes registered with IANA, with notes written for this site based on RFC 9110 (HTTP semantics) and the RFCs named in each entry.</p>
<p>The first digit gives the class: <code>1xx</code> informational, <code>2xx</code> success, <code>3xx</code> redirection, <code>4xx</code> the client's mistake, <code>5xx</code> the server's failure. A client that meets an unknown code treats it like the <code>x00</code> code of its class.</p>
<p>Search matches every word you type against the code, name and notes. Nothing leaves your device.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { 'Code or words': '418' }, expect: ["I'm a teapot", '4xx Client error'] };
