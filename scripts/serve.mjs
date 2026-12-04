// Minimal static server for a build directory (tests and agent checks). Usage: node scripts/serve.mjs <dir> <port>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const [dir = 'dist', port = '4400'] = process.argv.slice(2);
const root = path.resolve(dir);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  let f = path.join(root, p);
  if (f !== root && !f.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  if ((!fs.existsSync(f) || fs.statSync(f).isDirectory()) && fs.existsSync(path.join(f, 'index.html'))) { res.writeHead(301, { Location: `${p}/` }).end(); return; }
  let status = 200;
  if (!fs.existsSync(f)) { f = path.join(root, '404.html'); status = 404; }
  // Like production: precompressed .br/.gz from postbuild when accepted, hashed assets cached for good.
  const headers = { 'Content-Type': types[path.extname(f)] ?? 'application/octet-stream', Vary: 'Accept-Encoding',
    'Cache-Control': p.startsWith('/_astro/') ? 'public, max-age=31536000, immutable' : 'no-cache' };
  const accept = req.headers['accept-encoding'] ?? '';
  const enc = [['br', '.br'], ['gzip', '.gz']].find(([e, ext]) => accept.includes(e) && fs.existsSync(f + ext));
  if (enc) { headers['Content-Encoding'] = enc[0]; f += enc[1]; }
  res.writeHead(status, headers);
  fs.createReadStream(f).pipe(res);
}).listen(Number(port), '127.0.0.1', () => console.log(`serving ${root} on http://localhost:${port}`)); // loopback only
