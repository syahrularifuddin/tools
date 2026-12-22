// Writes the small test files in e2e/fixtures/ (committed; re-run only to change them).
// node scripts/make-fixtures.mjs
import fs from 'node:fs';
import path from 'node:path';
import { crc32 } from 'node:zlib';
import { chromium } from '@playwright/test';
import { zipSync, strToU8 } from 'fflate';
import gifenc from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifenc;
import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib';

const dir = path.resolve(import.meta.dirname, '../e2e/fixtures');
fs.mkdirSync(dir, { recursive: true });
const put = (name, data) => fs.writeFileSync(path.join(dir, name), data);

/* Text formats */
put('sample.txt', 'The quick brown fox jumps over the lazy dog.\nContact: ana@example.com or +62 812 3456 7890.\nVisit https://example.com/page?utm_source=news&id=7 #privacy @halo\n\nSecond paragraph. It has two sentences.\nthe quick brown fox\n');
put('sample.csv', 'name,city,age,score\nAna,Jakarta,31,88.5\nBudi,Bandung,27,\nCitra,Surabaya,45,92\nAna,Jakarta,31,88.5\nDewi,"Yogyakarta, DIY",38,75\n');
put('sample.tsv', 'name\tcity\tage\nAna\tJakarta\t31\nBudi\tBandung\t27\n');
put('sample.json', JSON.stringify({ name: 'Halo Tools', version: 2, tags: ['private', 'local'], owner: { city: 'Jakarta', active: true }, items: [{ id: 1, price: 9.5 }, { id: 2, price: 12 }] }, null, 2));
put('sample.yaml', 'name: Halo Tools\nversion: 2\ntags:\n  - private\n  - local\nowner:\n  city: Jakarta\n  active: true\n');
put('sample.xml', '<?xml version="1.0"?><catalog><book id="1"><title>Local First</title><price>9.50</price></book><book id="2"><title>Offline</title><price>12</price></book></catalog>');
put('sample.md', '# Halo Tools\n\nA **private** toolbox.\n\n## Features\n\n- Runs locally\n- [Docs](https://example.com/docs)\n\n### Install\n\n```sh\npnpm install\n```\n');
put('sample.html', '<!doctype html><html><head><title>Sample</title></head><body><h1>Hello</h1><p>A <strong>small</strong> page with a <a href="https://example.com">link</a>.</p><ul><li>One</li><li>Two</li></ul></body></html>');
put('sample.sql', "select id, name from users where active = 1 and city in ('Jakarta','Bandung') order by name;");
put('sample.css', '.card{color:#333;padding:12px 16px}.card:hover{color:#000}');
put('sample.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><!-- comment --><rect width="120" height="80" fill="#2563eb"/><circle cx="60" cy="40" r="24" fill="#ffffff"/></svg>');

/* ZIP and DOCX */
put('sample.zip', zipSync({ 'hello.txt': strToU8('Hello from a zip file.\n'), 'data/numbers.csv': strToU8('a,b\n1,2\n') }));
const docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Hello Word document</w:t></w:r></w:p><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Bold line</w:t></w:r></w:p></w:body></w:document>';
put('sample.docx', zipSync({
  '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
  '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
  'word/document.xml': strToU8(docXml),
}));

/* WAV: 1 s, 22050 Hz, 16-bit stereo, 440 Hz left / 660 Hz right, with 0.2 s of silence at both ends */
{
  const rate = 22050, n = rate, ch = 2;
  const buf = Buffer.alloc(44 + n * ch * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * ch * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(ch, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * ch * 2, 28); buf.writeUInt16LE(ch * 2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * ch * 2, 40);
  for (let i = 0; i < n; i++) {
    const on = i > rate * 0.2 && i < rate * 0.8 ? 0.5 : 0;
    buf.writeInt16LE(Math.round(on * 32767 * Math.sin((2 * Math.PI * 440 * i) / rate)), 44 + i * 4);
    buf.writeInt16LE(Math.round(on * 32767 * Math.sin((2 * Math.PI * 660 * i) / rate)), 46 + i * 4);
  }
  put('sample.wav', buf);
}

/* GIF: 3 frames, 48×32 */
{
  const gif = GIFEncoder();
  for (const [r, g, b] of [[37, 99, 235], [22, 163, 74], [220, 38, 38]]) {
    const px = new Uint8Array(48 * 32 * 4);
    for (let i = 0; i < 48 * 32; i++) px.set([r, g, b, 255], i * 4);
    const palette = quantize(px, 16);
    gif.writeFrame(applyPalette(px, palette), 48, 32, { palette, delay: 200 });
  }
  gif.finish();
  put('sample.gif', gif.bytes());
}

/* BMP: 4×2, 24-bit */
{
  const w = 4, h = 2, row = Math.ceil((w * 3) / 4) * 4;
  const b = Buffer.alloc(54 + row * h);
  b.write('BM', 0); b.writeUInt32LE(b.length, 2); b.writeUInt32LE(54, 10); b.writeUInt32LE(40, 14);
  b.writeInt32LE(w, 18); b.writeInt32LE(h, 22); b.writeUInt16LE(1, 26); b.writeUInt16LE(24, 28); b.writeUInt32LE(row * h, 34);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b.set([x * 60, y * 120, 200], 54 + y * row + x * 3);
  put('sample.bmp', b);
}

/* PDFs: 3 pages with text, metadata and a form field; a 2-page one; a password-protected one */
async function pdf(pages, title) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.setTitle(title); doc.setAuthor('Halo Tools tests'); doc.setCreator('make-fixtures');
  for (let i = 1; i <= pages; i++) {
    const p = doc.addPage([595, 842]);
    p.drawText(`${title}: page ${i}`, { x: 60, y: 760, size: 24, font, color: rgb(0.1, 0.1, 0.1) });
    p.drawText('Invoice number INV-0042, total Rp 1.250.000', { x: 60, y: 720, size: 12, font });
    p.drawRectangle({ x: 60, y: 600, width: 200, height: 80, color: rgb(0.15, 0.39, 0.92) });
  }
  return doc;
}
{
  const a = await pdf(3, 'Sample A');
  a.getForm().createTextField('name').addToPage(a.getPage(0), { x: 60, y: 520, width: 200, height: 24 });
  a.getForm().getTextField('name').setText('Ana');
  put('sample.pdf', await a.save());
  put('sample-2.pdf', await (await pdf(2, 'Sample B')).save());
  const c = await pdf(1, 'Locked');
  c.encrypt({ userPassword: 'secret', ownerPassword: 'owner-secret', permissions: { printing: 'highResolution', copying: false, modifying: false } });
  put('sample-locked.pdf', await c.save());
}

/* JPEG with EXIF (camera make/model, date, GPS) */
function exifSegment() {
  // Little-endian TIFF: IFD0 {Make, Model, DateTime, GPS IFD pointer}, GPS IFD {lat/long refs and values}.
  const t = [];
  const u16 = (v) => t.push(v & 255, v >> 8);
  const u32 = (v) => t.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
  const make = 'HaloCam\0', model = 'Fixture One\0', date = '2026:12:04 10:30:00\0';
  // Layout offsets (from TIFF start): header 8, IFD0 at 8 with 4 entries (2+48+4=54) -> data at 62.
  const ifd0 = 8, ifd0Size = 2 + 4 * 12 + 4, data0 = ifd0 + ifd0Size;
  const makeOff = data0, modelOff = makeOff + make.length, dateOff = modelOff + model.length;
  const gpsIfd = dateOff + date.length + ((dateOff + date.length) % 2);
  const gpsSize = 2 + 4 * 12 + 4, gpsData = gpsIfd + gpsSize;
  t.push(0x49, 0x49); u16(42); u32(ifd0);
  u16(4);
  u16(0x010f); u16(2); u32(make.length); u32(makeOff);
  u16(0x0110); u16(2); u32(model.length); u32(modelOff);
  u16(0x0132); u16(2); u32(date.length); u32(dateOff);
  u16(0x8825); u16(4); u32(1); u32(gpsIfd);
  u32(0);
  for (const s of [make, model, date]) for (const c of s) t.push(c.charCodeAt(0));
  while (t.length < gpsIfd) t.push(0);
  u16(4);
  u16(1); u16(2); u32(2); t.push(83, 0, 0, 0); // GPSLatitudeRef "S"
  u16(2); u16(5); u32(3); u32(gpsData); // GPSLatitude 6/1 12/1 0/1
  u16(3); u16(2); u32(2); t.push(69, 0, 0, 0); // GPSLongitudeRef "E"
  u16(4); u16(5); u32(3); u32(gpsData + 24); // GPSLongitude 106/1 49/1 0/1
  u32(0);
  for (const [n, d] of [[6, 1], [12, 1], [0, 1], [106, 1], [49, 1], [0, 1]]) { u32(n); u32(d); }
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'binary'), Buffer.from(t)]);
  const seg = Buffer.alloc(4); seg.writeUInt16BE(0xffe1, 0); seg.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([seg, body]);
}

/* Images and video drawn in Chrome */
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const out = await page.evaluate(async () => {
  const draw = (w, h, bg) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } else {
      const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2563eb'); g.addColorStop(1, '#f59e0b');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    x.fillStyle = '#111827'; x.beginPath(); x.arc(w / 2, h / 2, Math.min(w, h) / 4, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#ffffff'; x.font = 'bold 14px sans-serif'; x.fillText('HT', w / 2 - 10, h / 2 + 5);
    return c;
  };
  const url = (c, t, q) => c.toDataURL(t, q).split(',')[1];
  const res = {
    png: url(draw(96, 64), 'image/png'),
    jpg: url(draw(96, 64), 'image/jpeg', 0.9),
    webp: url(draw(96, 64), 'image/webp', 0.9),
    white: url(draw(96, 64, '#ffffff'), 'image/png'),
    green: url(draw(96, 64, '#00b140'), 'image/png'),
    big: url(draw(800, 600), 'image/jpeg', 0.85),
  };
  // 2 s WebM: moving square + 440 Hz tone
  const c = draw(160, 120); const x = c.getContext('2d');
  const ac = new AudioContext(); const osc = ac.createOscillator(); const dest = ac.createMediaStreamDestination();
  osc.connect(dest); osc.start();
  const stream = new MediaStream([...c.captureStream(15).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus' });
  const chunks = []; rec.ondataavailable = (e) => chunks.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  rec.start();
  const t0 = performance.now();
  await new Promise((r) => { const f = () => { const t = performance.now() - t0; x.fillStyle = '#f59e0b'; x.fillRect(0, 0, 160, 120); x.fillStyle = '#2563eb'; x.fillRect((t / 20) % 140, 40, 20, 20); if (t < 2000) requestAnimationFrame(f); else r(); }; f(); });
  rec.stop(); await done; osc.stop();
  const blob = new Blob(chunks, { type: 'video/webm' });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = ''; for (const b of bytes) s += String.fromCharCode(b);
  res.webm = btoa(s);
  return res;
});
await browser.close();
const b64 = (s) => Buffer.from(s, 'base64');
put('sample.png', b64(out.png));
put('sample.webp', b64(out.webp));
put('white-background.png', b64(out.white));
put('green-screen.png', b64(out.green));
put('large.jpg', b64(out.big));
const jpg = b64(out.jpg);
put('sample.jpg', Buffer.concat([jpg.subarray(0, 2), exifSegment(), jpg.subarray(2)])); // EXIF right after SOI
put('sample.webm', b64(out.webm));
console.log('fixtures:', fs.readdirSync(dir).join(', '));

/* PNG with stand-ins for the three AI labels: C2PA (caBX), XMP source type, Stable Diffusion prompt */
{
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), Buffer.from(data)]), len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const png = fs.readFileSync(path.join(dir, 'sample.png'));
  put('sample-ai.png', Buffer.concat([png.subarray(0, 33),
    chunk('caBX', '\0\0\0\x20jumb\0\0\0\x18jumdc2pa\0\x11\0\x10'),
    chunk('iTXt', 'XML:com.adobe.xmp\0\0\0\0\0<x:xmpmeta xmlns:x="adobe:ns:meta/"><Iptc4xmpExt:DigitalSourceType>trainedAlgorithmicMedia</Iptc4xmpExt:DigitalSourceType></x:xmpmeta>'),
    chunk('tEXt', 'parameters\0a red cat\nSteps: 20, Sampler: Euler a, Seed: 1'),
    png.subarray(33)]));
}
