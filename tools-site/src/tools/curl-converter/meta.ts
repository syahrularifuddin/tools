import type { ToolExtras, ToolMeta } from '../../lib/types';

export default {
  slug: 'curl-converter',
  name: 'cURL Converter',
  description: 'Turn a cURL command into Fetch, Axios, Python, Go, PHP, Node.js or HTTPie code. Nothing is sent.',
  category: 'developer',
  keywords: ['curl', 'convert', 'fetch', 'axios', 'python requests', 'go', 'php', 'node', 'httpie', 'http request', 'code generator'],
  aliases: ['curl to fetch', 'curl to python', 'curl to code', 'copy as curl'],
  icon: 'square-terminal',
  related: ['curl-generator', 'fetch-generator', 'axios-generator', 'httpie-generator'],
} satisfies ToolMeta;

export const how: ToolExtras['how'] = `
<p>The command is split into words the way bash does it: <code>'single'</code> quotes are literal, <code>"double"</code> quotes honour <code>\\"</code>, <code>\\$</code> and <code>\\\\</code>, <code>$'…'</code> understands <code>\\n</code>, <code>\\t</code>, <code>\\xHH</code> and <code>\\uHHHH</code>, and a backslash at the end of a line joins it to the next.</p>
<p>The options are then read like curl reads them: <code>-X</code> sets the method, <code>-H</code> adds headers, <code>-d</code>/<code>--data-raw</code>/<code>--data-urlencode</code> make a POST body (several are joined with <code>&amp;</code>, with <code>Content-Type: application/x-www-form-urlencoded</code> unless you set one), <code>--json</code> adds JSON headers, <code>-F</code> builds a multipart form, <code>-G</code> moves the data into the query string, <code>-u</code> becomes a <code>Basic</code> header, <code>-b</code> a <code>Cookie</code> header, and <code>-I</code> a HEAD request. Options that only change curl's own output (<code>-s</code>, <code>-o</code>, <code>-v</code>…) are listed and ignored; anything else that cannot be converted is listed as a warning.</p>
<p>The page only writes code. It never sends the request, and the command you paste stays in this tab.</p>`;

export const e2e: ToolExtras['e2e'] = {
  fill: { 'cURL command': "curl -H 'X-Probe: 42' https://example.com/ping" },
  expect: "'X-Probe': '42'",
};
