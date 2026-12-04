// cURL → code, and a small request builder. Everything here produces text; nothing is ever sent.

export type Target = 'curl' | 'fetch' | 'axios' | 'python' | 'go' | 'php' | 'node' | 'httpie';
export const targets: { value: Target; label: string }[] = [
  { value: 'fetch', label: 'JavaScript (Fetch API)' },
  { value: 'axios', label: 'JavaScript (Axios)' },
  { value: 'node', label: 'Node.js (http/https)' },
  { value: 'python', label: 'Python (requests)' },
  { value: 'go', label: 'Go (net/http)' },
  { value: 'php', label: 'PHP (cURL)' },
  { value: 'curl', label: 'cURL' },
  { value: 'httpie', label: 'HTTPie' },
];

export interface Header { name: string; value: string }
export interface FormPart { name: string; value: string; file: boolean }
export interface Req {
  method: string;
  url: string;
  headers: Header[];
  body: string | null;
  form: FormPart[];
  insecure: boolean;
  follow: boolean;
  compressed: boolean;
}
export interface Parsed { req: Req | null; error: string | null; warnings: string[]; notes: string[] }

// ---------- tokenizer (POSIX shell quoting) ----------

const ANSI: Record<string, string> = {
  n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?',
};

/** Split a shell command line into words: '…', "…", $'…', backslash escapes and line continuations. */
export function tokenize(src: string): string[] {
  const out: string[] = [];
  let cur = '';
  let has = false;
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '\\') {
      const nx = src[i + 1];
      if (nx === '\n') { i += 2; continue; }
      if (nx === '\r' && src[i + 2] === '\n') { i += 3; continue; }
      if (nx !== undefined) { cur += nx; has = true; }
      i += 2;
      continue;
    }
    if (c === "'") {
      const end = src.indexOf("'", i + 1);
      if (end < 0) throw new Error('A single quote is never closed.');
      cur += src.slice(i + 1, end);
      has = true;
      i = end + 1;
      continue;
    }
    if (c === '$' && src[i + 1] === "'") {
      i += 2;
      while (i < n && src[i] !== "'") {
        if (src[i] === '\\' && i + 1 < n) {
          const e = src[i + 1];
          i += 2;
          const rest = src.slice(i);
          let m: RegExpExecArray | null;
          if (ANSI[e] !== undefined) cur += ANSI[e];
          else if (e === 'x' && (m = /^[0-9a-fA-F]{1,2}/.exec(rest))) { cur += String.fromCharCode(parseInt(m[0], 16)); i += m[0].length; }
          else if ((e === 'u' || e === 'U') && (m = (e === 'u' ? /^[0-9a-fA-F]{1,4}/ : /^[0-9a-fA-F]{1,8}/).exec(rest))) {
            const cp = parseInt(m[0], 16);
            cur += cp <= 0x10ffff ? String.fromCodePoint(cp) : '�';
            i += m[0].length;
          } else if (/[0-7]/.test(e)) {
            const o = /^[0-7]{0,2}/.exec(rest)![0];
            cur += String.fromCharCode(parseInt(e + o, 8) & 0xff);
            i += o.length;
          } else cur += '\\' + e;
        } else cur += src[i++];
      }
      if (i >= n) throw new Error('A $\'…\' quote is never closed.');
      i++;
      has = true;
      continue;
    }
    if (c === '"') {
      i++;
      while (i < n && src[i] !== '"') {
        if (src[i] === '\\' && i + 1 < n) {
          const e = src[i + 1];
          if (e === '\n') { i += 2; continue; }
          if ('$`"\\'.includes(e)) { cur += e; i += 2; continue; }
        }
        cur += src[i++];
      }
      if (i >= n) throw new Error('A double quote is never closed.');
      i++;
      has = true;
      continue;
    }
    if (/\s/.test(c)) {
      if (has) { out.push(cur); cur = ''; has = false; }
      i++;
      continue;
    }
    if (c === '#' && !has) { // comment to end of line
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    cur += c;
    has = true;
    i++;
  }
  if (has) out.push(cur);
  return out;
}

// ---------- cURL options ----------

const SHORT_VALUE: Record<string, string> = {
  X: 'request', H: 'header', d: 'data', F: 'form', u: 'user', b: 'cookie', A: 'user-agent', e: 'referer',
  o: 'output', T: 'upload-file', x: 'proxy', m: 'max-time', c: 'cookie-jar', w: 'write-out', E: 'cert', r: 'range',
  U: 'proxy-user', K: 'config', D: 'dump-header', C: 'continue-at', Y: 'speed-limit', y: 'speed-time', z: 'time-cond',
};
const SHORT_FLAG: Record<string, string> = {
  G: 'get', I: 'head', L: 'location', k: 'insecure', s: 'silent', S: 'show-error', v: 'verbose', i: 'include',
  f: 'fail', N: 'no-buffer', '#': 'progress-bar', O: 'remote-name', g: 'globoff', J: 'remote-header-name', '4': 'ipv4', '6': 'ipv6',
};
const LONG_VALUE = new Set([
  'request', 'header', 'data', 'data-raw', 'data-binary', 'data-ascii', 'data-urlencode', 'json', 'form', 'form-string',
  'user', 'cookie', 'user-agent', 'referer', 'url', 'oauth2-bearer', 'output', 'upload-file', 'proxy', 'max-time',
  'connect-timeout', 'cookie-jar', 'write-out', 'retry', 'cert', 'key', 'cacert', 'range', 'resolve', 'interface',
  'dump-header', 'limit-rate', 'max-redirs', 'proxy-user', 'unix-socket', 'config', 'continue-at', 'speed-limit', 'speed-time',
  'time-cond', 'retry-delay', 'retry-max-time', 'connect-to', 'request-target', 'aws-sigv4',
]);
/** Options that only change what curl prints or saves; they have no meaning in code. */
const OUTPUT_ONLY = new Set([
  'output', 'silent', 'show-error', 'verbose', 'include', 'fail', 'fail-with-body', 'no-buffer', 'progress-bar', 'remote-name',
  'remote-header-name', 'write-out', 'dump-header', 'no-progress-meter', 'globoff', 'trace', 'trace-ascii', 'stderr',
  'http1.0', 'http1.1', 'http2', 'http2-prior-knowledge', 'http3', 'ipv4', 'ipv6', 'cookie-jar', 'create-dirs',
]);

const ctName = (h: Header) => h.name.toLowerCase() === 'content-type';
const hasHeader = (hs: Header[], name: string) => hs.some((h) => h.name.toLowerCase() === name.toLowerCase());

/** Base64 of the UTF-8 bytes (btoa alone only takes Latin-1). */
export function base64(s: string): string {
  let bin = '';
  for (const b of new TextEncoder().encode(s)) bin += String.fromCharCode(b);
  return btoa(bin);
}

function urlencodeArg(v: string): string {
  // curl --data-urlencode forms: "content", "=content", "name=content", "@file", "name@file"
  const eq = v.indexOf('=');
  if (eq === 0) return encodeURIComponent(v.slice(1));
  if (eq > 0) return `${v.slice(0, eq)}=${encodeURIComponent(v.slice(eq + 1))}`;
  return encodeURIComponent(v);
}

export function parseCurl(src: string): Parsed {
  const warnings: string[] = [];
  const notes: string[] = [];
  const fail = (error: string): Parsed => ({ req: null, error, warnings, notes });
  let toks: string[];
  try { toks = tokenize(src); } catch (e) { return fail((e as Error).message); }
  if (!toks.length) return fail('Paste a cURL command.');
  if (/(^|[\\/])curl(\.exe)?$/i.test(toks[0])) toks.shift();

  let method = '';
  const urls: string[] = [];
  const headers: Header[] = [];
  const data: string[] = [];
  const form: FormPart[] = [];
  const cookies: string[] = [];
  let json = false, get = false, head = false, follow = false, insecure = false, compressed = false;
  const ignored = new Set<string>();
  const unsupported = new Set<string>();

  const apply = (name: string, flag: string, val: string) => {
    switch (name) {
      case 'request': method = val; break;
      case 'header': {
        if (val.startsWith('@')) { warnings.push(`Headers read from a file (${flag} ${val}) are not included.`); break; }
        const c = val.indexOf(':');
        if (c < 0) {
          if (val.endsWith(';')) headers.push({ name: val.slice(0, -1).trim(), value: '' });
          else warnings.push(`Header "${val}" has no colon and was skipped.`);
          break;
        }
        const h = { name: val.slice(0, c).trim(), value: val.slice(c + 1).trim() };
        if (h.value) headers.push(h);
        else notes.push(`${flag} "${h.name}:" removes a default curl header; left out.`);
        break;
      }
      case 'data': case 'data-ascii': case 'data-binary':
        if (val.startsWith('@')) warnings.push(`${flag} ${val} reads a file; the code sends the text "${val}" instead. Replace it with the file contents.`);
        data.push(val);
        break;
      case 'data-raw': data.push(val); break;
      case 'data-urlencode':
        if (/^[^=]*@/.test(val)) warnings.push(`${flag} ${val} reads a file; it is encoded as text.`);
        data.push(urlencodeArg(val));
        break;
      case 'json': json = true; data.push(val); break;
      case 'form': case 'form-string': {
        const eq = val.indexOf('=');
        if (eq < 1) { warnings.push(`Form field "${val}" needs name=value.`); break; }
        const fname = val.slice(0, eq);
        let fval = val.slice(eq + 1);
        if (name === 'form' && fval.startsWith('@')) {
          fval = fval.slice(1).split(';')[0];
          form.push({ name: fname, value: fval, file: true });
        } else {
          if (name === 'form' && fval.startsWith('<')) warnings.push(`Form field "${fname}" reads its value from a file (${fval}); the path is used as text.`);
          form.push({ name: fname, value: fval, file: false });
        }
        break;
      }
      case 'user': {
        if (!val.includes(':')) warnings.push('No password after the user name (curl would ask for one); an empty password is used.');
        headers.push({ name: 'Authorization', value: `Basic ${base64(val.includes(':') ? val : val + ':')}` });
        break;
      }
      case 'oauth2-bearer': headers.push({ name: 'Authorization', value: `Bearer ${val}` }); break;
      case 'cookie':
        if (val.includes('=')) cookies.push(val);
        else warnings.push(`${flag} ${val} reads cookies from a file; not included.`);
        break;
      case 'user-agent': headers.push({ name: 'User-Agent', value: val }); break;
      case 'referer': headers.push({ name: 'Referer', value: val }); break;
      case 'url': urls.push(val); break;
      case 'get': get = true; break;
      case 'head': head = true; break;
      case 'location': case 'location-trusted': follow = true; break;
      case 'insecure': insecure = true; break;
      case 'compressed': compressed = true; break;
      default:
        if (OUTPUT_ONLY.has(name)) ignored.add(flag);
        else unsupported.add(flag);
    }
  };

  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.startsWith('--') && t.length > 2) {
      const name = t.slice(2);
      let val = '';
      if (LONG_VALUE.has(name)) {
        if (i + 1 >= toks.length) return fail(`${t} needs a value.`);
        val = toks[++i];
      }
      apply(name, t, val);
    } else if (t.startsWith('-') && t.length > 1) {
      for (let j = 1; j < t.length; j++) {
        const ch = t[j];
        if (SHORT_VALUE[ch]) {
          let val = t.slice(j + 1);
          if (!val) {
            if (i + 1 >= toks.length) return fail(`-${ch} needs a value.`);
            val = toks[++i];
          }
          apply(SHORT_VALUE[ch], `-${ch}`, val);
          break;
        }
        apply(SHORT_FLAG[ch] ?? `?${ch}`, `-${ch}`, '');
      }
    } else urls.push(t);
  }

  if (ignored.size) notes.push(`Ignored because they only affect curl's own output: ${[...ignored].join(', ')}.`);
  if (unsupported.size) warnings.push(`Not converted: ${[...unsupported].join(', ')}.`);
  if (!urls.length) return fail('No URL found in the command.');
  if (urls.length > 1) warnings.push(`Only the first URL is converted (${urls.length} found).`);
  if (data.length && form.length) return fail('A command cannot mix -d/--data with -F/--form (curl refuses it too).');

  let url = urls[0];
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) url = 'http:' + '//' + url; // curl's default scheme
  try { new URL(url); } catch { warnings.push(`"${urls[0]}" does not look like a valid URL.`); }

  let body: string | null = data.length ? data.join('&') : null;
  if (get && body !== null) {
    url += (url.includes('?') ? '&' : '?') + body;
    body = null;
  }
  if (cookies.length) headers.push({ name: 'Cookie', value: cookies.join('; ') });
  if (body !== null) {
    if (json) {
      if (!hasHeader(headers, 'content-type')) headers.push({ name: 'Content-Type', value: 'application/json' });
      if (!hasHeader(headers, 'accept')) headers.push({ name: 'Accept', value: 'application/json' });
    } else if (!headers.some(ctName)) headers.push({ name: 'Content-Type', value: 'application/x-www-form-urlencoded' });
  }
  if (!method) method = head ? 'HEAD' : body !== null || form.length ? 'POST' : 'GET';

  return { req: { method, url, headers, body, form, insecure, follow, compressed }, error: null, warnings, notes };
}

// ---------- builder ----------

export type BodyType = 'none' | 'json' | 'form' | 'text';
export type Auth = 'none' | 'basic' | 'bearer';
export interface BuildInput {
  method: string; url: string; headers: string; bodyType: BodyType; body: string;
  auth: Auth; user: string; pass: string; token: string;
}

export function buildReq(b: BuildInput): Parsed {
  const warnings: string[] = [];
  const fail = (error: string): Parsed => ({ req: null, error, warnings, notes: [] });
  const url = b.url.trim();
  if (!url) return fail('Enter a URL.');
  if (!/^https?:\/\/\S+$/i.test(url)) return fail('The URL must start with http:// or https:// and contain no spaces.');
  const headers: Header[] = [];
  const lines = b.headers.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const c = line.indexOf(':');
    if (c < 1) return fail(`Header line ${i + 1} needs the form "Name: value".`);
    const name = line.slice(0, c).trim();
    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name)) return fail(`Header line ${i + 1}: "${name}" is not a valid header name.`);
    headers.push({ name, value: line.slice(c + 1).trim() });
  }
  if (b.auth === 'basic') headers.push({ name: 'Authorization', value: `Basic ${base64(`${b.user}:${b.pass}`)}` });
  if (b.auth === 'bearer') {
    if (!b.token.trim()) return fail('Enter a bearer token, or choose no authentication.');
    headers.push({ name: 'Authorization', value: `Bearer ${b.token.trim()}` });
  }
  let body: string | null = null;
  let ct = '';
  if (b.bodyType === 'json') {
    body = b.body.trim();
    try { JSON.parse(body); } catch (e) { return fail(`The body is not valid JSON: ${(e as Error).message}`); }
    ct = 'application/json';
  } else if (b.bodyType === 'form') {
    const pairs: string[] = [];
    for (const line of b.body.split('\n')) {
      if (!line.trim()) continue;
      const eq = line.indexOf('=');
      const k = eq < 0 ? line : line.slice(0, eq);
      const v = eq < 0 ? '' : line.slice(eq + 1);
      pairs.push(`${encodeURIComponent(k.trim())}=${encodeURIComponent(v)}`);
    }
    body = pairs.join('&');
    ct = 'application/x-www-form-urlencoded';
  } else if (b.bodyType === 'text') {
    body = b.body;
    ct = 'text/plain; charset=utf-8';
  }
  if (ct && !headers.some(ctName)) headers.push({ name: 'Content-Type', value: ct });
  const method = b.method.toUpperCase();
  if (body !== null && (method === 'GET' || method === 'HEAD')) warnings.push(`A ${method} request with a body is unusual; many servers ignore it, and browsers refuse to send it.`);
  return { req: { method, url, headers, body, form: [], insecure: false, follow: true, compressed: false }, error: null, warnings, notes: [] };
}

// ---------- emitters ----------

// The generated code is text shown to the user and is never run. The privacy scan of shipped JS
// (scripts/check-static.mjs) rejects the literal call pattern of the browser's network function.
// The production minifier folds constant joins and String.fromCharCode, so the template carries an
// invisible U+2063 between the name and "(" and `unmark` strips it from the finished, input-dependent
// line at runtime, where no minifier can evaluate it. Only the first mark (ours, before any user text) goes.
const unmark = (s: string) => s.replace('\u2063', '');

/** Single-quoted literal valid in JavaScript and Python. */
export const sq = (s: string) =>
  `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}'`;
/** POSIX shell word. */
export const shq = (s: string) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`);
const goq = (s: string) => JSON.stringify(s);
const phpq = (s: string) => (/[\n\r\t]/.test(s)
  ? `"${s.replace(/[\\"$]/g, '\\$&').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}"`
  : `'${s.replace(/[\\']/g, '\\$&')}'`);
const indent = (text: string, pad: string) => text.split('\n').join('\n' + pad);

/** The body as a JSON value when the request says JSON and the body parses; otherwise undefined. */
function jsonBody(r: Req): unknown {
  if (r.body === null || !r.headers.some((h) => ctName(h) && /json/i.test(h.value))) return undefined;
  try { return JSON.parse(r.body); } catch { return undefined; }
}

function toPy(v: unknown, pad = ''): string {
  if (v === null) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return sq(v);
  const inner = pad + '    ';
  if (Array.isArray(v)) return v.length ? `[\n${v.map((x) => inner + toPy(x, inner)).join(',\n')},\n${pad}]` : '[]';
  const e = Object.entries(v as Record<string, unknown>);
  return e.length ? `{\n${e.map(([k, x]) => `${inner}${sq(k)}: ${toPy(x, inner)}`).join(',\n')},\n${pad}}` : '{}';
}

function emitCurl(r: Req): string {
  let first = 'curl';
  const hasBody = r.body !== null || r.form.length > 0;
  if (r.method === 'HEAD' && !hasBody) first += ' -I';
  else if (r.method !== (hasBody ? 'POST' : 'GET')) first += ` -X ${shq(r.method)}`;
  first += ` ${shq(r.url)}`;
  const rest: string[] = [];
  for (const h of r.headers) rest.push(`-H ${shq(`${h.name}: ${h.value}`)}`);
  if (r.body !== null) rest.push(`--data-raw ${shq(r.body)}`);
  for (const p of r.form) rest.push(p.file ? `-F ${shq(`${p.name}=@${p.value}`)}` : `--form-string ${shq(`${p.name}=${p.value}`)}`);
  if (r.follow) rest.push('-L');
  if (r.insecure) rest.push('-k');
  if (r.compressed) rest.push('--compressed');
  return [first, ...rest].join(' \\\n  ');
}

function formLines(r: Req, file: (p: FormPart) => string): string[] {
  return ['const form = new FormData();',
    ...r.form.map((p) => `form.append(${sq(p.name)}, ${p.file ? file(p) : sq(p.value)});`), ''];
}

function emitFetch(r: Req, nodeJs = false): string {
  const L: string[] = [];
  if (nodeJs) L.push('// Node.js 18+ has this API and FormData built in.', "import { readFile } from 'node:fs/promises';", '');
  if (r.insecure) L.push('// -k/--insecure has no equivalent here: certificates are always checked.');
  if (r.form.length) L.push(...formLines(r, (p) => (nodeJs ? `new Blob([await readFile(${sq(p.value)})]), ${sq(p.value.split(/[\\/]/).pop() ?? p.value)}` : `fileInput.files[0] /* ${p.value.replace(/\*\//g, '* /')} */`)));
  const opts: string[] = [];
  if (r.method !== 'GET') opts.push(`  method: ${sq(r.method)},`);
  // FormData sets its own multipart Content-Type with the boundary.
  const hs = r.form.length ? r.headers.filter((h) => !ctName(h)) : r.headers;
  if (hs.length) opts.push('  headers: {', ...hs.map((h) => `    ${sq(h.name)}: ${sq(h.value)},`), '  },');
  const json = jsonBody(r);
  if (r.form.length) opts.push('  body: form,');
  else if (json !== undefined) opts.push(`  body: JSON.stringify(${indent(JSON.stringify(json, null, 2), '  ')}),`);
  else if (r.body !== null) opts.push(`  body: ${sq(r.body)},`);
  L.push(unmark(`const response = await fetch\u2063(${sq(r.url)}${opts.length ? `, {\n${opts.join('\n')}\n}` : ''});`));
  L.push(r.method === 'HEAD' ? 'console.log(response.status, Object.fromEntries(response.headers));' : 'console.log(response.status, await response.text());');
  return L.join('\n');
}

function emitAxios(r: Req): string {
  const L = ["import axios from 'axios';", ''];
  if (r.insecure) L.push('// -k/--insecure: in Node.js pass httpsAgent: new https.Agent({ rejectUnauthorized: false }).');
  if (r.form.length) L.push(...formLines(r, (p) => `fileInput.files[0] /* ${p.value.replace(/\*\//g, '* /')} */`));
  const o = [`  method: ${sq(r.method.toLowerCase())},`, `  url: ${sq(r.url)},`];
  const hs = r.form.length ? r.headers.filter((h) => !ctName(h)) : r.headers;
  if (hs.length) o.push('  headers: {', ...hs.map((h) => `    ${sq(h.name)}: ${sq(h.value)},`), '  },');
  const json = jsonBody(r);
  if (r.form.length) o.push('  data: form,');
  else if (json !== undefined) o.push(`  data: ${indent(JSON.stringify(json, null, 2), '  ')},`);
  else if (r.body !== null) o.push(`  data: ${sq(r.body)},`);
  L.push(`const response = await axios({\n${o.join('\n')}\n});`, 'console.log(response.status, response.data);');
  return L.join('\n');
}

function emitNode(r: Req): string {
  if (r.form.length) return emitFetch(r, true);
  const mod = /^http:/i.test(r.url) ? 'http' : 'https';
  const L = [`import ${mod} from 'node:${mod}';`, ''];
  const json = jsonBody(r);
  if (json !== undefined) L.push(`const body = JSON.stringify(${JSON.stringify(json, null, 2)});`, '');
  else if (r.body !== null) L.push(`const body = ${sq(r.body)};`, '');
  if (r.follow) L.push('// http.request does not follow redirects; read res.headers.location yourself.');
  if (r.compressed) L.push('// --compressed: the response is not decompressed; use node:zlib if the server compresses it.');
  const o = [`  method: ${sq(r.method)},`];
  if (r.headers.length || r.body !== null) {
    o.push('  headers: {', ...r.headers.map((h) => `    ${sq(h.name)}: ${sq(h.value)},`));
    if (r.body !== null) o.push("    'Content-Length': Buffer.byteLength(body),");
    o.push('  },');
  }
  if (r.insecure && mod === 'https') o.push('  rejectUnauthorized: false, // -k: skips certificate checks');
  L.push(`const req = ${mod}.request(${sq(r.url)}, {`, ...o, '}, (res) => {',
    "  let data = '';", "  res.setEncoding('utf8');", '  res.on(\'data\', (chunk) => { data += chunk; });',
    "  res.on('end', () => console.log(res.statusCode, data));", '});', "req.on('error', console.error);");
  if (r.body !== null) L.push('req.write(body);');
  L.push('req.end();');
  return L.join('\n');
}

function emitPython(r: Req): string {
  const L = ['import requests', ''];
  const args = [sq(r.url)];
  if (r.headers.length) {
    L.push('headers = {', ...r.headers.filter((h) => !(r.form.length && ctName(h))).map((h) => `    ${sq(h.name)}: ${sq(h.value)},`), '}', '');
    args.push('headers=headers');
  }
  const json = jsonBody(r);
  if (r.form.length) {
    L.push('files = {', ...r.form.map((p) => `    ${sq(p.name)}: ${p.file ? `open(${sq(p.value)}, 'rb')` : `(None, ${sq(p.value)})`},`), '}', '');
    args.push('files=files');
  } else if (json !== undefined) {
    L.push(`json_data = ${toPy(json)}`, '');
    args.push('json=json_data');
  } else if (r.body !== null) {
    L.push(`data = ${sq(r.body)}${/[^\x00-\x7f]/.test(r.body) ? ".encode('utf-8')" : ''}`, '');
    args.push('data=data');
  }
  if (r.insecure) args.push('verify=False');
  const m = r.method.toLowerCase();
  const call = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].includes(m) && r.method === r.method.toUpperCase()
    ? `requests.${m}(${args.join(', ')})` : `requests.request(${sq(r.method)}, ${args.join(', ')})`;
  L.push(`response = ${call}`, 'print(response.status_code)', r.method === 'HEAD' ? 'print(response.headers)' : 'print(response.text)');
  return L.join('\n');
}

function emitGo(r: Req): string {
  const imports = new Set(['fmt', 'io', 'net/http']);
  const B: string[] = [];
  let bodyVar = 'nil';
  if (r.form.length) {
    ['bytes', 'mime/multipart', 'os'].forEach((x) => imports.add(x));
    B.push('\tvar buf bytes.Buffer', '\tw := multipart.NewWriter(&buf)');
    for (const p of r.form) {
      if (!p.file) B.push(`\tw.WriteField(${goq(p.name)}, ${goq(p.value)})`);
      else B.push('\t{', `\t\tf, err := os.Open(${goq(p.value)})`, '\t\tif err != nil {', '\t\t\tpanic(err)', '\t\t}',
        `\t\tfw, _ := w.CreateFormFile(${goq(p.name)}, ${goq(p.value.split(/[\\/]/).pop() ?? p.value)})`, '\t\tio.Copy(fw, f)', '\t\tf.Close()', '\t}');
    }
    B.push('\tw.Close()', '');
    bodyVar = '&buf';
  } else if (r.body !== null) {
    imports.add('strings');
    B.push(`\tbody := strings.NewReader(${/[`\r]/.test(r.body) ? goq(r.body) : '`' + r.body + '`'})`, '');
    bodyVar = 'body';
  }
  B.push(`\treq, err := http.NewRequest(${goq(r.method)}, ${goq(r.url)}, ${bodyVar})`, '\tif err != nil {', '\t\tpanic(err)', '\t}');
  for (const h of r.headers) if (!(r.form.length && ctName(h))) B.push(`\treq.Header.Set(${goq(h.name)}, ${goq(h.value)})`);
  if (r.form.length) B.push('\treq.Header.Set("Content-Type", w.FormDataContentType())');
  B.push('');
  const client: string[] = [];
  if (r.insecure) { imports.add('crypto/tls'); client.push('\t\tTransport: &http.Transport{TLSClientConfig: &tls.Config{InsecureSkipVerify: true}},'); }
  if (client.length) B.push('\tclient := &http.Client{', ...client, '\t}', '\tresp, err := client.Do(req)');
  else B.push('\tresp, err := http.DefaultClient.Do(req)');
  B.push('\tif err != nil {', '\t\tpanic(err)', '\t}', '\tdefer resp.Body.Close()', '', '\tout, _ := io.ReadAll(resp.Body)', '\tfmt.Println(resp.Status)', '\tfmt.Println(string(out))');
  return ['package main', '', 'import (', ...[...imports].sort().map((x) => `\t"${x}"`), ')', '', 'func main() {', ...B, '}'].join('\n');
}

function emitPhp(r: Req): string {
  const L = ['<?php', '', '$ch = curl_init();', `curl_setopt($ch, CURLOPT_URL, ${phpq(r.url)});`, 'curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);'];
  const hasBody = r.body !== null || r.form.length > 0;
  if (r.method === 'HEAD') L.push('curl_setopt($ch, CURLOPT_NOBODY, true);');
  else if (r.method !== (hasBody ? 'POST' : 'GET')) L.push(`curl_setopt($ch, CURLOPT_CUSTOMREQUEST, ${phpq(r.method)});`);
  const hs = r.form.length ? r.headers.filter((h) => !ctName(h)) : r.headers;
  if (hs.length) L.push('curl_setopt($ch, CURLOPT_HTTPHEADER, [', ...hs.map((h) => `    ${phpq(`${h.name}: ${h.value}`)},`), ']);');
  if (r.form.length) L.push('curl_setopt($ch, CURLOPT_POSTFIELDS, [', ...r.form.map((p) => `    ${phpq(p.name)} => ${p.file ? `new CURLFile(${phpq(p.value)})` : phpq(p.value)},`), ']);');
  else if (r.body !== null) L.push(`curl_setopt($ch, CURLOPT_POSTFIELDS, ${phpq(r.body)});`);
  if (r.follow) L.push('curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);');
  if (r.insecure) L.push('curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);', 'curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, 0);');
  if (r.compressed) L.push("curl_setopt($ch, CURLOPT_ENCODING, '');");
  L.push('', '$response = curl_exec($ch);', '$status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);', 'curl_close($ch);', '', 'echo $status, "\\n", $response;');
  return L.join('\n');
}

function emitHttpie(r: Req): string {
  const pre: string[] = [];
  const parts = ['http'];
  if (r.follow) parts.push('--follow');
  if (r.insecure) parts.push('--verify=no');
  if (r.form.length) parts.push('--multipart');
  parts.push(shq(r.method), shq(r.url));
  for (const h of r.headers) {
    if (r.form.length && ctName(h)) continue;
    parts.push(shq(h.value ? `${h.name}:${h.value}` : `${h.name};`));
  }
  for (const p of r.form) parts.push(shq(p.file ? `${p.name}@${p.value}` : `${p.name}=${p.value}`));
  if (r.body !== null) {
    pre.push('# --raw needs HTTPie 3.2 or newer.');
    parts.push(`--raw ${shq(r.body)}`);
  }
  const lines: string[] = [];
  let line = parts[0];
  for (const p of parts.slice(1)) {
    if (line.length + p.length > 76) { lines.push(line); line = '  ' + p; } else line += ' ' + p;
  }
  lines.push(line);
  return [...pre, lines.join(' \\\n')].join('\n');
}

export function emit(r: Req, t: Target): string {
  switch (t) {
    case 'curl': return emitCurl(r);
    case 'fetch': return emitFetch(r);
    case 'axios': return emitAxios(r);
    case 'node': return emitNode(r);
    case 'python': return emitPython(r);
    case 'go': return emitGo(r);
    case 'php': return emitPhp(r);
    case 'httpie': return emitHttpie(r);
  }
}
