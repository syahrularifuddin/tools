// Emitters for the targets no page starts with (Node.js, Python, Go, PHP): loaded when one is picked.
import { ctName, emitFetch, emit as emitFirst, jsonBody, sq, type Req, type Target } from './logic';

const goq = (s: string) => JSON.stringify(s);
const phpq = (s: string) => (/[\n\r\t]/.test(s)
  ? `"${s.replace(/[\\"$]/g, '\\$&').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}"`
  : `'${s.replace(/[\\']/g, '\\$&')}'`);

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

/** Code for any target. */
export function emit(r: Req, t: Target): string {
  switch (t) {
    case 'node': return emitNode(r);
    case 'python': return emitPython(r);
    case 'go': return emitGo(r);
    case 'php': return emitPhp(r);
    default: return emitFirst(r, t);
  }
}
