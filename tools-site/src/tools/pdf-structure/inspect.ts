// Walks an opened PDF (pdf.js for document info, @cantoo/pdf-lib for the object graph) and
// collects what the inspector shows. Not pure: needs the libraries and decoded streams.
// pdf-lib loads on first use, after a file has been chosen.
import type { PDFDict, PDFObject, PDFDocument, PDFRawStream as RawStream } from '@cantoo/pdf-lib';
import type { Opened } from '../pdf-viewer/pdfjs';
import {
  headerVersion, effectiveVersion, standardsFromXmp, parseFontName, isStandard14, describeCs,
  scanColorOps, type CsSpec, type ColorModel, type PageBox,
} from './logic';

export type Section = 'overview' | 'pages' | 'version' | 'fonts' | 'attachments' | 'colors' | 'size' | 'objects';
type Lib = typeof import('@cantoo/pdf-lib');

export interface Overview {
  pages: number; title: string; author: string; subject: string; keywords: string; creator: string; producer: string;
  created: Date | null; modified: Date | null; encrypted: boolean; formFields: number; outline: number;
  pageLabels: string[] | null; tagged: boolean;
}
export interface VersionInfo {
  header: string | null; catalog: string | null; effective: string | null; standards: string[];
  linearized: boolean; encrypted: boolean; objectStreams: boolean; xrefStream: boolean; objects: number;
}
export interface FontRow { name: string; subset: boolean; type: string; embedded: string; encoding: string; pages: number[] }
export interface Attachment { name: string; description: string; size: number | null; where: string; data: () => Uint8Array }
export interface ColorRow { label: string; model: ColorModel; pages: number[]; sources: string[] }
export interface SizeInfo { parts: { label: string; bytes: number }[]; top: { ref: string; kind: string; bytes: number }[]; estimated: boolean }
export interface TreeNode { key: string; type: string; preview: string; kids: (() => TreeNode[]) | null }
export interface Report {
  overview?: Overview; pages?: PageBox[]; version?: VersionInfo; fonts?: FontRow[];
  attachments?: Attachment[]; colors?: ColorRow[]; size?: SizeInfo; tree?: TreeNode[];
}

let libP: Promise<Lib> | null = null;
const lib = () => { libP ??= import('@cantoo/pdf-lib'); libP.catch(() => (libP = null)); return libP; };
const tick = () => new Promise((r) => setTimeout(r, 0));

async function loadDoc(L: Lib, o: Opened): Promise<PDFDocument> {
  const base = { updateMetadata: false, throwOnInvalidObject: false };
  try {
    return await L.PDFDocument.load(o.bytes, { ...base, password: o.password || undefined });
  } catch {
    // Owner-password-only files: the structure is readable, strings stay encrypted.
    return await L.PDFDocument.load(o.bytes, { ...base, ignoreEncryption: true });
  }
}

export async function inspect(o: Opened, want: Set<Section>, progress: (msg: string) => void = () => {}): Promise<Report> {
  const r: Report = {};
  const { doc } = o;
  const meta = await doc.getMetadata().catch(() => null);
  const info = (meta?.info ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof info[k] === 'string' ? (info[k] as string).trim() : '');
  const encrypted = !!info.EncryptFilterName || !!o.password;

  if (want.has('overview')) {
    const { PDFDateString } = await import('pdfjs-dist');
    const outline = await doc.getOutline().catch(() => null);
    const count = (items: { items?: unknown[] }[] | null): number => (items ?? []).reduce((a, i) => a + 1 + count((i.items ?? []) as { items?: unknown[] }[]), 0);
    const fields = await doc.getFieldObjects().catch(() => null);
    const mark = await doc.getMarkInfo().catch(() => null);
    r.overview = {
      pages: doc.numPages, title: str('Title'), author: str('Author'), subject: str('Subject'), keywords: str('Keywords'),
      creator: str('Creator'), producer: str('Producer'),
      created: PDFDateString.toDateObject(str('CreationDate')), modified: PDFDateString.toDateObject(str('ModDate')),
      encrypted, formFields: fields ? fields.size : 0, outline: count(outline as { items?: unknown[] }[] | null),
      pageLabels: await doc.getPageLabels().catch(() => null), tagged: !!mark?.Marked,
    };
  }

  if (want.has('pages')) {
    r.pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const vp = page.getViewport({ scale: 1 });
      r.pages.push({ page: n, width: vp.width, height: vp.height, rotation: page.rotate });
      if (n % 25 === 0) { progress(`Reading page sizes… ${n} of ${doc.numPages}`); await tick(); }
    }
  }

  const needLib = ['version', 'fonts', 'attachments', 'colors', 'size', 'objects'].some((s) => want.has(s as Section));
  if (!needLib) return r;
  progress('Reading the PDF structure…');
  const L = await lib();
  const pdf = await loadDoc(L, o);
  const ctx = pdf.context;
  const { PDFName, PDFDict, PDFArray, PDFRef, PDFRawStream, PDFNumber, PDFString, PDFHexString, PDFBool, PDFNull, decodePDFRawStream } = L;
  const N = (s: string) => PDFName.of(s);
  const look = (x: PDFObject | undefined): PDFObject | undefined => (x instanceof PDFRef ? ctx.lookup(x) : x);
  const dictOf = (x: PDFObject | undefined): PDFDict | undefined => {
    const v = look(x);
    return v instanceof PDFDict ? v : v instanceof PDFRawStream ? v.dict : undefined;
  };
  const name = (x: PDFObject | undefined): string => { const v = look(x); return v instanceof PDFName ? v.decodeText() : ''; };
  const text = (x: PDFObject | undefined): string => { const v = look(x); return v instanceof PDFString || v instanceof PDFHexString ? v.decodeText() : v instanceof PDFName ? v.decodeText() : ''; };
  const decode = (s: RawStream): Uint8Array => decodePDFRawStream(s).decode();
  const pages = pdf.getPages();
  // Constructor names are minified in the build, so name object kinds explicitly.
  const kindOf = (v: PDFObject): string => v instanceof PDFDict ? 'Dictionary' : v instanceof PDFArray ? 'Array' : v instanceof PDFName ? 'Name'
    : v instanceof PDFString || v instanceof PDFHexString ? 'String' : v instanceof PDFNumber ? 'Number' : v instanceof PDFBool ? 'Boolean' : v instanceof PDFRawStream ? 'Stream' : 'Object';

  if (want.has('version')) {
    let objStm = false, xref = false, objects = 0;
    for (const [, obj] of ctx.enumerateIndirectObjects()) {
      objects++;
      const t = obj instanceof PDFRawStream ? name(obj.dict.get(N('Type'))) : '';
      if (t === 'ObjStm') objStm = true;
      if (t === 'XRef') xref = true;
    }
    const header = headerVersion(o.bytes);
    const catalog = name(pdf.catalog.get(N('Version'))) || null;
    const xmp = typeof (meta?.metadata as { getRaw?: () => string } | undefined)?.getRaw === 'function' ? (meta!.metadata as unknown as { getRaw: () => string }).getRaw() : '';
    r.version = {
      header, catalog, effective: effectiveVersion(header, catalog), standards: standardsFromXmp(xmp ?? '', str('GTS_PDFXVersion')),
      linearized: !!info.IsLinearized, encrypted, objectStreams: objStm, xrefStream: xref, objects,
    };
  }

  /** Visit a page's resources and those of the form XObjects it draws (each once). */
  const walkResources = (res: PDFDict | undefined, visit: (res: PDFDict, depth: number) => void, seen = new Set<PDFObject>(), depth = 0) => {
    if (!res || seen.has(res) || depth > 8) return;
    seen.add(res);
    visit(res, depth);
    const xo = dictOf(res.get(N('XObject')));
    for (const [, v] of xo?.entries() ?? []) {
      const d = dictOf(v);
      if (d && name(d.get(N('Subtype'))) === 'Form') walkResources(dictOf(d.get(N('Resources'))), visit, seen, depth + 1);
    }
  };

  if (want.has('fonts')) {
    const rows = new Map<PDFObject, FontRow>();
    const fontRow = (f: PDFDict): FontRow => {
      const sub = name(f.get(N('Subtype')));
      const { name: fname, subset } = parseFontName(name(f.get(N('BaseFont'))) || name(f.get(N('Name'))) || (sub === 'Type3' ? 'Type 3 font' : ''));
      let desc = dictOf(f.get(N('FontDescriptor')));
      let type = sub || 'Unknown';
      let encoding = '';
      if (sub === 'Type0') {
        const arr = look(f.get(N('DescendantFonts')));
        const d = arr instanceof PDFArray ? dictOf(arr.get(0)) : undefined;
        if (d) { type = `Type0 (${name(d.get(N('Subtype'))) || 'CIDFont'})`; desc = dictOf(d.get(N('FontDescriptor'))); }
      }
      const enc = look(f.get(N('Encoding')));
      if (enc instanceof PDFName) encoding = enc.decodeText();
      else if (enc instanceof PDFDict) encoding = `${name(enc.get(N('BaseEncoding'))) || 'Built-in'}${enc.has(N('Differences')) ? ' + differences' : ''}`;
      else if (enc instanceof PDFRawStream) encoding = `Embedded CMap${name(enc.dict.get(N('CMapName'))) ? ` (${name(enc.dict.get(N('CMapName')))})` : ''}`;
      else encoding = 'Built-in';
      let embedded: string;
      if (sub === 'Type3') embedded = 'Yes (drawn glyphs)';
      else if (desc && (desc.has(N('FontFile')) || desc.has(N('FontFile2')) || desc.has(N('FontFile3')))) {
        const ff3 = dictOf(desc.get(N('FontFile3')));
        embedded = ff3 ? `Yes (${name(ff3.get(N('Subtype'))) || 'CFF'})` : desc.has(N('FontFile2')) ? 'Yes (TrueType)' : 'Yes (Type 1)';
      } else embedded = isStandard14(fname) ? 'No (standard font)' : 'No';
      return { name: fname, subset, type, embedded, encoding, pages: [] };
    };
    pages.forEach((p, i) => walkResources(p.node.Resources(), (res) => {
      const fonts = dictOf(res.get(N('Font')));
      for (const [, v] of fonts?.entries() ?? []) {
        const key = v instanceof PDFRef ? ctx.lookup(v) ?? v : v;
        const f = dictOf(v);
        if (!f || !key) continue;
        let row = rows.get(key);
        if (!row) { row = fontRow(f); rows.set(key, row); }
        if (row.pages.at(-1) !== i + 1) row.pages.push(i + 1);
      }
    }));
    r.fonts = [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  if (want.has('attachments')) {
    const list: Attachment[] = [];
    const fromSpec = (spec: PDFObject | undefined, where: string, fallbackDesc = '') => {
      const fs = dictOf(spec);
      if (!fs) return;
      const ef = dictOf(fs.get(N('EF')));
      const stream = look(ef?.get(N('UF')) ?? ef?.get(N('F')));
      if (!(stream instanceof PDFRawStream)) return;
      const params = dictOf(stream.dict.get(N('Params')));
      const sizeObj = look(params?.get(N('Size')));
      list.push({
        name: text(fs.get(N('UF'))) || text(fs.get(N('F'))) || 'attachment',
        description: text(fs.get(N('Desc'))) || fallbackDesc,
        size: sizeObj instanceof PDFNumber ? sizeObj.asNumber() : null,
        where,
        data: () => decode(stream),
      });
    };
    const walkTree = (node: PDFDict | undefined, depth = 0) => {
      if (!node || depth > 20) return;
      const names = look(node.get(N('Names')));
      if (names instanceof PDFArray) for (let i = 1; i < names.size(); i += 2) fromSpec(names.get(i), 'Document');
      const kids = look(node.get(N('Kids')));
      if (kids instanceof PDFArray) for (let i = 0; i < kids.size(); i++) walkTree(dictOf(kids.get(i)), depth + 1);
    };
    walkTree(dictOf(dictOf(pdf.catalog.get(N('Names')))?.get(N('EmbeddedFiles'))));
    pages.forEach((p, i) => {
      const annots = look(p.node.get(N('Annots')));
      if (!(annots instanceof PDFArray)) return;
      for (let k = 0; k < annots.size(); k++) {
        const a = dictOf(annots.get(k));
        if (a && name(a.get(N('Subtype'))) === 'FileAttachment') fromSpec(a.get(N('FS')), `Page ${i + 1} (note)`, text(a.get(N('Contents'))));
      }
    });
    for (const a of list) if (a.size === null) { try { a.size = a.data().length; } catch { /* unsupported filter: size unknown */ } }
    r.attachments = list;
  }

  if (want.has('colors')) {
    const rows = new Map<string, ColorRow>();
    const toSpec = (x: PDFObject | undefined, depth = 0): CsSpec => {
      const v = look(x);
      if (v instanceof PDFName) return { family: v.decodeText() };
      if (!(v instanceof PDFArray) || !v.size() || depth > 4) return { family: '' };
      const family = name(v.get(0));
      if (family === 'ICCBased') { const n = look(dictOf(v.get(1))?.get(N('N'))); return { family, n: n instanceof PDFNumber ? n.asNumber() : undefined }; }
      if (family === 'Indexed' || family === 'I') return { family, base: toSpec(v.get(1), depth + 1) };
      if (family === 'Separation') return { family, colorant: name(v.get(1)) };
      if (family === 'DeviceN') { const c = look(v.get(1)); return { family, colorants: c instanceof PDFArray ? c.asArray().map((x) => name(x)) : [] }; }
      return { family };
    };
    const add = (cs: CsSpec, page: number, source: string) => {
      if (!cs.family) return;
      const d = describeCs(cs);
      let row = rows.get(d.label);
      if (!row) { row = { label: d.label, model: d.model, pages: [], sources: [] }; rows.set(d.label, row); }
      if (!row.pages.includes(page)) row.pages.push(page);
      if (!row.sources.includes(source)) row.sources.push(source);
    };
    const latin1 = new TextDecoder('latin1');
    const scanStream = (s: PDFObject | undefined, res: PDFDict | undefined, page: number) => {
      const v = look(s);
      const streams = v instanceof PDFArray ? v.asArray().map(look) : [v];
      let content = '';
      for (const st of streams) if (st instanceof PDFRawStream) { try { content += latin1.decode(decode(st)) + '\n'; } catch { /* unsupported filter */ } }
      const { device, named } = scanColorOps(content);
      for (const f of device) add({ family: f }, page, 'Drawing');
      const csDict = dictOf(res?.get(N('ColorSpace')));
      for (const n of named) { const spec = csDict?.get(N(n)); if (spec) add(toSpec(spec), page, 'Drawing'); }
    };
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const res = p.node.Resources();
      scanStream(p.node.get(N('Contents')), res, i + 1);
      walkResources(res, (rd, depth) => {
        const xo = dictOf(rd.get(N('XObject')));
        for (const [, v] of xo?.entries() ?? []) {
          const x = look(v);
          if (!(x instanceof PDFRawStream)) continue;
          const sub = name(x.dict.get(N('Subtype')));
          if (sub === 'Image') {
            const im = look(x.dict.get(N('ImageMask')));
            if (!(im instanceof PDFBool && im.asBoolean())) add(toSpec(x.dict.get(N('ColorSpace'))), i + 1, 'Images');
          } else if (sub === 'Form' && depth < 8) scanStream(x, dictOf(x.dict.get(N('Resources'))) ?? rd, i + 1);
        }
      });
      if (i % 10 === 9) { progress(`Scanning colours… page ${i + 1} of ${pages.length}`); await tick(); }
    }
    r.colors = [...rows.values()];
  }

  if (want.has('size')) {
    const fontFiles = new Set<PDFObject>(), contents = new Set<PDFObject>(), appearances = new Set<PDFObject>();
    const addRef = (set: Set<PDFObject>, x: PDFObject | undefined) => { if (x instanceof PDFRef) set.add(x); };
    const objs = ctx.enumerateIndirectObjects();
    for (const [, obj] of objs) {
      const d = obj instanceof PDFDict ? obj : null;
      if (!d) continue;
      const t = name(d.get(N('Type')));
      if (t === 'FontDescriptor') for (const k of ['FontFile', 'FontFile2', 'FontFile3']) addRef(fontFiles, d.get(N(k)));
      if (t === 'Page') { const c = d.get(N('Contents')); const cv = look(c); if (cv instanceof PDFArray) cv.asArray().forEach((x) => addRef(contents, x)); else addRef(contents, c); }
      const ap = dictOf(d.get(N('AP')));
      for (const [, v] of ap?.entries() ?? []) {
        const av = look(v);
        if (av instanceof PDFDict) for (const [, s] of av.entries()) addRef(appearances, s); else addRef(appearances, v);
      }
    }
    const fontRefs = new Set([...fontFiles].map(String)), contentRefs = new Set([...contents].map(String)), apRefs = new Set([...appearances].map(String));
    let objStmBytes = 0, plainSum = 0;
    const items: { ref: string; kind: string; label: string; bytes: number; plain: boolean }[] = [];
    for (const [ref, obj] of objs) {
      const id = ref.toString();
      if (obj instanceof PDFRawStream) {
        const t = name(obj.dict.get(N('Type'))), sub = name(obj.dict.get(N('Subtype')));
        const bytes = obj.contents.length + obj.dict.sizeInBytes() + 40;
        if (t === 'ObjStm') { objStmBytes += bytes; continue; }
        if (t === 'XRef') continue; // counted as structure overhead
        const label = sub === 'Image' ? 'Images' : fontRefs.has(id) ? 'Fonts' : t === 'Metadata' ? 'Metadata' : t === 'EmbeddedFile' ? 'Attachments'
          : apRefs.has(id) ? 'Forms and annotations' : contentRefs.has(id) || sub === 'Form' ? 'Page content' : 'Other objects';
        const kind = sub === 'Image' ? 'Image' : label === 'Fonts' ? 'Font file' : t === 'Metadata' ? 'XMP metadata' : t === 'EmbeddedFile' ? 'Attached file'
          : sub === 'Form' ? 'Form XObject' : contentRefs.has(id) ? 'Page content stream' : t || sub || 'Stream';
        items.push({ ref: id, kind, label, bytes, plain: false });
      } else {
        const d = obj instanceof PDFDict ? obj : null;
        const t = d ? name(d.get(N('Type'))) : '';
        const label = t === 'Font' || t === 'FontDescriptor' ? 'Fonts' : t === 'Annot' || d?.has(N('FT')) || t === 'AcroForm' ? 'Forms and annotations'
          : d?.has(N('Producer')) || d?.has(N('CreationDate')) ? 'Metadata' : 'Other objects';
        const bytes = obj.sizeInBytes();
        plainSum += bytes;
        items.push({ ref: id, kind: t || (label === 'Metadata' ? 'Document info' : kindOf(obj)), label, bytes, plain: true });
      }
    }
    // ponytail: objects packed in object streams are compressed together; their share of the
    // compressed bytes is estimated in proportion to their uncompressed size.
    const k = objStmBytes > 0 && plainSum > 0 ? objStmBytes / plainSum : 1;
    for (const it of items) if (it.plain) it.bytes = objStmBytes > 0 ? it.bytes * k : it.bytes + 20;
    const sums = new Map<string, number>();
    for (const it of items) sums.set(it.label, (sums.get(it.label) ?? 0) + it.bytes);
    const order = ['Images', 'Fonts', 'Page content', 'Forms and annotations', 'Metadata', 'Attachments', 'Other objects'];
    r.size = {
      parts: order.map((label) => ({ label, bytes: sums.get(label) ?? 0 })),
      top: items.sort((a, b) => b.bytes - a.bytes).slice(0, 10).map((it) => ({ ref: it.ref, kind: it.kind, bytes: Math.round(it.bytes) })),
      estimated: objStmBytes > 0,
    };
  }

  if (want.has('objects')) {
    const node = (key: string, x: PDFObject | undefined, depth: number, path: Set<PDFObject>): TreeNode => {
      const isRefObj = x instanceof PDFRef;
      const v = look(x);
      const refTag = isRefObj ? ` (${x.toString()})` : '';
      if (isRefObj && v && path.has(v)) return { key, type: 'Reference', preview: `${x.toString()}, already open above`, kids: null };
      const next = new Set(path); if (v) next.add(v);
      const kidsOf = (entries: [string, PDFObject][]) => () => entries.slice(0, 200).map(([k2, c]) => node(k2, c, depth + 1, next));
      if (v instanceof PDFDict || v instanceof PDFRawStream) {
        const d = v instanceof PDFDict ? v : v.dict;
        const t = name(d.get(N('Type'))) || name(d.get(N('Subtype')));
        const entries = d.entries().map(([k2, c]) => [k2.decodeText(), c] as [string, PDFObject]);
        const extra = v instanceof PDFRawStream ? `, stream ${v.contents.length.toLocaleString('en-US')} bytes` : '';
        return { key, type: (v instanceof PDFRawStream ? 'Stream' : 'Dictionary') + refTag, preview: `${t ? `${t}, ` : ''}${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}${extra}`, kids: depth < 30 ? kidsOf(entries) : null };
      }
      if (v instanceof PDFArray) {
        const arr = v.asArray();
        return { key, type: `Array${refTag}`, preview: `${arr.length} item${arr.length === 1 ? '' : 's'}${arr.length > 200 ? ' (first 200 shown)' : ''}`, kids: depth < 30 ? kidsOf(arr.map((c, i) => [String(i), c])) : null };
      }
      if (v instanceof PDFName) return { key, type: `Name${refTag}`, preview: `/${v.decodeText()}`, kids: null };
      if (v instanceof PDFString || v instanceof PDFHexString) { const s = v.decodeText(); return { key, type: `String${refTag}`, preview: s.length > 120 ? `${s.slice(0, 120)}…` : s, kids: null }; }
      if (v instanceof PDFNumber) return { key, type: `Number${refTag}`, preview: String(v.asNumber()), kids: null };
      if (v instanceof PDFBool) return { key, type: `Boolean${refTag}`, preview: String(v.asBoolean()), kids: null };
      if (v === PDFNull || v === undefined) return { key, type: 'Null', preview: isRefObj ? `${x.toString()} (missing object)` : 'null', kids: null };
      return { key, type: kindOf(v), preview: '', kids: null };
    };
    const trailer = ctx.trailerInfo;
    r.tree = [node('Root (catalog)', trailer.Root, 0, new Set())];
    if (trailer.Info) r.tree.push(node('Info', trailer.Info, 0, new Set()));
  }
  return r;
}
