import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'fetch-generator',
  name: 'Fetch API Code Generator',
  description: 'Write JavaScript Fetch API code for an HTTP request: method, headers, JSON or form body, auth.',
  category: 'developer',
  keywords: ['fetch', 'javascript', 'http request', 'api', 'code generator'],
  icon: 'braces',
  engine: 'curl-converter',
  props: { mode: 'build', target: 'fetch' },
  related: ['curl-converter', 'curl-generator', 'axios-generator', 'httpie-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>Fill in the method, URL, headers, body and authentication; the code updates as you type. A JSON body is checked before it is used, form fields are URL-encoded for you, and the right <code>Content-Type</code> is added unless you set your own. Basic authentication becomes an <code>Authorization: Basic</code> header with the Base64 of <code>user:password</code>.</p>
<p>Switch <strong>Output</strong> to get the same request as cURL, Fetch, Axios, Node.js, Python, Go, PHP or HTTPie. The page only writes code; it never sends the request.</p>`;

export const e2e: ToolExtras['e2e'] = { fill: { URL: 'https://example.com/e2e' }, expect: "('https://example.com/e2e', {" };
