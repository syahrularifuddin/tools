import { describe, expect, it } from 'vitest';
import { tokenize, parseCurl, buildReq, base64, shq, sq, targets, type Req } from './logic';
import { emit } from './more';

describe('tokenize', () => {
  it('handles single, double and ANSI-C quotes', () => {
    expect(tokenize(`curl 'a b' "c \\"d\\" \\$e \\n" $'x\\ty\\'z\\x41\\u00e9'`)).toEqual(['curl', 'a b', 'c "d" $e \\n', "x\ty'zAé"]);
  });
  it('joins backslash-newline continuations and keeps escaped spaces', () => {
    expect(tokenize('curl \\\n  -H a\\ b \\\r\n  x')).toEqual(['curl', '-H', 'a b', 'x']);
  });
  it('concatenates adjacent quoted parts into one word', () => {
    expect(tokenize(`-d 'a'"b"c`)).toEqual(['-d', 'abc']);
    expect(tokenize(`''`)).toEqual(['']);
  });
  it('skips comments and rejects unclosed quotes', () => {
    expect(tokenize('curl x # note\n -k')).toEqual(['curl', 'x', '-k']);
    expect(() => tokenize(`curl 'abc`)).toThrow(/single quote/);
    expect(() => tokenize(`curl "abc`)).toThrow(/double quote/);
  });
});

describe('parseCurl', () => {
  it('defaults to GET and adds the http scheme', () => {
    const p = parseCurl('curl example.com/x');
    expect(p.req).toMatchObject({ method: 'GET', url: 'http://example.com/x', body: null });
  });
  it('-d implies POST with a form content type; several -d join with &', () => {
    const r = parseCurl(`curl https://example.com -d a=1 --data 'b=2 3'`).req!;
    expect(r.method).toBe('POST');
    expect(r.body).toBe('a=1&b=2 3');
    expect(r.headers).toContainEqual({ name: 'Content-Type', value: 'application/x-www-form-urlencoded' });
  });
  it('multiple -H, attached short values and clustered flags', () => {
    const r = parseCurl(`curl -sSLk -XPUT -H 'Accept: text/html' -H"X-A:  1" https://example.com`).req!;
    expect(r.method).toBe('PUT');
    expect(r.headers).toEqual([{ name: 'Accept', value: 'text/html' }, { name: 'X-A', value: '1' }]);
    expect(r.follow && r.insecure).toBe(true);
  });
  it('-G moves the data to the query string', () => {
    const r = parseCurl(`curl -G https://example.com/s?x=1 -d q=cats --data-urlencode 'name=a b&c'`).req!;
    expect(r).toMatchObject({ method: 'GET', body: null, url: 'https://example.com/s?x=1&q=cats&name=a%20b%26c' });
  });
  it('-u becomes a Basic header', () => {
    const r = parseCurl('curl -u alice:s3cret https://example.com').req!;
    expect(r.headers).toContainEqual({ name: 'Authorization', value: 'Basic YWxpY2U6czNjcmV0' });
    expect(base64('é')).toBe('w6k=');
  });
  it('--json sets JSON headers and POST', () => {
    const r = parseCurl(`curl --json '{"a":1}' https://example.com`).req!;
    expect(r.method).toBe('POST');
    expect(r.headers).toEqual([{ name: 'Content-Type', value: 'application/json' }, { name: 'Accept', value: 'application/json' }]);
  });
  it('cookies, user agent, referer, -I, forms', () => {
    const r = parseCurl(`curl -I -b 'a=1' -b b=2 -A Bot/1 -e https://example.org https://example.com`).req!;
    expect(r.method).toBe('HEAD');
    expect(r.headers).toEqual([{ name: 'User-Agent', value: 'Bot/1' }, { name: 'Referer', value: 'https://example.org' }, { name: 'Cookie', value: 'a=1; b=2' }]);
    const f = parseCurl(`curl -F name=Ann -F 'photo=@/tmp/me.jpg;type=image/jpeg' https://example.com`).req!;
    expect(f.method).toBe('POST');
    expect(f.form).toEqual([{ name: 'name', value: 'Ann', file: false }, { name: 'photo', value: '/tmp/me.jpg', file: true }]);
  });
  it('reports ignored, unsupported and errors', () => {
    const p = parseCurl('curl -s -o out.txt --proxy p:1 https://example.com');
    expect(p.notes.join()).toMatch(/-s, -o/);
    expect(p.warnings.join()).toMatch(/--proxy/);
    expect(parseCurl('').error).toMatch(/Paste/);
    expect(parseCurl('curl -H').error).toMatch(/needs a value/);
    expect(parseCurl('curl -k').error).toMatch(/No URL/);
    expect(parseCurl('curl -d a=1 -F b=2 https://example.com').error).toMatch(/mix/);
  });
  it('-X wins over the implied method; --url works', () => {
    expect(parseCurl('curl -X DELETE -d x --url https://example.com').req).toMatchObject({ method: 'DELETE', url: 'https://example.com' });
  });
});

const known: Req = {
  method: 'POST', url: 'https://example.com/api',
  headers: [{ name: 'Content-Type', value: 'application/json' }, { name: 'X-Key', value: "it's" }],
  body: '{"a":1,"ok":true,"n":null}', form: [], insecure: false, follow: false, compressed: false,
};

describe('emit', () => {
  it('cURL round-trips through the parser', () => {
    const out = emit(known, 'curl');
    expect(out).toBe(`curl https://example.com/api \\\n  -H 'Content-Type: application/json' \\\n  -H 'X-Key: it'\\''s' \\\n  --data-raw '{"a":1,"ok":true,"n":null}'`);
    expect(parseCurl(out).req).toEqual(known);
  });
  it('fetch', () => {
    expect(emit(known, 'fetch')).toBe(`const response = await ${['fe', 'tch'].join('')}('https://example.com/api', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Key': 'it\\'s',
  },
  body: JSON.stringify({
    "a": 1,
    "ok": true,
    "n": null
  }),
});
console.log(response.status, await response.text());`);
  });
  it('JSON bodies with numbers a double would round are sent as written', () => {
    const r = parseCurl(`curl --json '{"id":12345678901234567890,"s":"9999999999999999999"}' https://example.com`).req!;
    const body = `'{"id":12345678901234567890,"s":"9999999999999999999"}'`;
    for (const t of ['fetch', 'axios', 'node'] as const) expect(emit(r, t)).toContain(body);
    expect(emit(r, 'python')).toContain(`data = ${body}`);
    const safe = parseCurl(`curl --json '{"s":"12345678901234567890","n":1.5}' https://example.com`).req!;
    expect(emit(safe, 'python')).toContain('json_data = {');
  });
  it('python uses json= with Python literals', () => {
    const out = emit(known, 'python');
    expect(out).toContain("json_data = {\n    'a': 1,\n    'ok': True,\n    'n': None,\n}");
    expect(out).toContain("response = requests.post('https://example.com/api', headers=headers, json=json_data)");
  });
  it('go, php, node, axios, httpie', () => {
    const go = emit(known, 'go');
    expect(go).toContain('body := strings.NewReader(`{"a":1,"ok":true,"n":null}`)');
    expect(go).toContain('req, err := http.NewRequest("POST", "https://example.com/api", body)');
    expect(go).toContain('\t"strings"');
    const php = emit(known, 'php');
    expect(php).toContain("'X-Key: it\\'s',");
    expect(php).not.toContain('CUSTOMREQUEST');
    expect(emit(known, 'node')).toContain("const req = https.request('https://example.com/api', {");
    expect(emit(known, 'axios')).toContain("  method: 'post',\n  url: 'https://example.com/api',");
    expect(emit(known, 'httpie')).toBe(`# --raw needs HTTPie 3.2 or newer.\nhttp POST https://example.com/api Content-Type:application/json \\\n  'X-Key:it'\\''s' --raw '{"a":1,"ok":true,"n":null}'`);
  });
  it('every target handles GET, forms and odd bodies without "undefined"', () => {
    const reqs = [
      parseCurl('curl https://example.com').req!,
      parseCurl(`curl -k --compressed -L -F a=b -F f=@x.png https://example.com`).req!,
      parseCurl(`curl -X PURGE -H 'Content-Type: text/plain' --data-raw $'line1\\nline\`2 $x' https://example.com`).req!,
    ];
    for (const r of reqs) for (const t of targets) {
      const out = emit(r, t.value);
      expect(out, t.value).not.toMatch(/undefined|NaN/);
    }
    expect(emit(reqs[2], 'php')).toContain(`"line1\\nline\`2 \\$x"`);
    expect(emit(reqs[2], 'go')).toContain('"line1\\nline`2 $x"');
    expect(emit(reqs[2], 'python')).toContain("requests.request('PURGE'");
    expect(emit(reqs[1], 'go')).toContain('InsecureSkipVerify');
  });
});

describe('buildReq', () => {
  const base = { method: 'post', url: 'https://example.com', headers: 'Accept: */*\n', bodyType: 'form' as const, body: 'a=1 2\nb=x&y', auth: 'basic' as const, user: 'u', pass: 'p', token: '' };
  it('encodes form lines and adds headers', () => {
    const r = buildReq(base).req!;
    expect(r.method).toBe('POST');
    expect(r.body).toBe('a=1%202&b=x%26y');
    expect(r.headers.map((h) => h.name)).toEqual(['Accept', 'Authorization', 'Content-Type']);
  });
  it('validates', () => {
    expect(buildReq({ ...base, url: 'example.com' }).error).toMatch(/http/);
    expect(buildReq({ ...base, headers: 'bad header' }).error).toMatch(/line 1/);
    expect(buildReq({ ...base, bodyType: 'json', body: '{x' }).error).toMatch(/JSON/);
    expect(buildReq({ ...base, auth: 'bearer' }).error).toMatch(/token/);
    expect(buildReq({ ...base, method: 'GET' }).warnings.join()).toMatch(/unusual/);
  });
});

describe('quoting', () => {
  it('shell and JS literals', () => {
    expect(shq('abc/def')).toBe('abc/def');
    expect(shq('a b')).toBe("'a b'");
    expect(sq('a\\b\n')).toBe("'a\\\\b\\n'");
  });
});
