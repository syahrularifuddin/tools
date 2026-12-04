// Pure helpers for the PDF inspector: units and paper sizes, versions, font names,
// colour-space classification, content-stream colour operators and size breakdowns.

/* ---------- units and paper sizes ---------- */

export const ptToMm = (pt: number) => (pt * 25.4) / 72;
export const ptToIn = (pt: number) => pt / 72;

/** Portrait sizes in points (width × height). */
export const PAPERS: [string, number, number][] = [
  ['A0', 2384, 3370], ['A1', 1684, 2384], ['A2', 1191, 1684], ['A3', 842, 1191],
  ['A4', 595, 842], ['A5', 420, 595], ['A6', 298, 420],
  ['B4', 709, 1001], ['B5', 499, 709],
  ['Letter', 612, 792], ['Legal', 612, 1008], ['Tabloid', 792, 1224], ['Executive', 522, 756],
];

/** "A4 portrait", "Letter landscape", "Square" or null, with ±tol points of slack. */
export function paperName(w: number, h: number, tol = 2): string | null {
  if (!(w > 0 && h > 0)) return null;
  const short = Math.min(w, h), long = Math.max(w, h);
  for (const [name, pw, ph] of PAPERS) {
    if (Math.abs(short - pw) <= tol && Math.abs(long - ph) <= tol) return `${name} ${w > h ? 'landscape' : 'portrait'}`;
  }
  return Math.abs(w - h) <= tol ? 'Square' : null;
}

export interface PageBox { page: number; width: number; height: number; rotation: number }
export interface SizeGroup { width: number; height: number; pages: number[] }

/** Group pages with the same displayed size (to 0.5 pt), in order of first appearance. */
export function groupSizes(pages: PageBox[]): SizeGroup[] {
  const groups = new Map<string, SizeGroup>();
  for (const p of pages) {
    const key = `${Math.round(p.width * 2)}x${Math.round(p.height * 2)}`;
    const g = groups.get(key);
    if (g) g.pages.push(p.page); else groups.set(key, { width: p.width, height: p.height, pages: [p.page] });
  }
  return [...groups.values()];
}

/** [1,2,3,5,7,8] -> "1–3, 5, 7–8" */
export function pageList(pages: number[]): string {
  const s = [...new Set(pages)].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    out.push(j > i ? `${s[i]}–${s[j]}` : String(s[i]));
    i = j;
  }
  return out.join(', ');
}

/** Round for display without float noise: 595.2756 -> "595.28". */
export const num = (n: number, d = 2) => String(Number(n.toFixed(d)));

/* ---------- versions ---------- */

/** The "%PDF-x.y" version from the first 1024 bytes, or null. */
export function headerVersion(bytes: Uint8Array): string | null {
  const head = String.fromCharCode(...bytes.subarray(0, 1024));
  return /%PDF-(\d\.\d)/.exec(head)?.[1] ?? null;
}

/** The catalog's /Version wins only when it is newer than the header (ISO 32000-1, 7.2.2). */
export function effectiveVersion(header: string | null, catalog: string | null): string | null {
  if (!catalog || !/^\d\.\d$/.test(catalog)) return header;
  if (!header) return catalog;
  return Number(catalog) > Number(header) ? catalog : header;
}

/** Linearized ("fast web view") files declare it in the first object. */
export function isLinearized(bytes: Uint8Array): boolean {
  return /\/Linearized\b/.test(String.fromCharCode(...bytes.subarray(0, 1024)));
}

/** PDF/A and PDF/X claims from XMP text (and the Info dict's GTS_PDFXVersion). */
export function standardsFromXmp(xmp: string, infoPdfx = ''): string[] {
  const out: string[] = [];
  const tag = (name: string) => new RegExp(`${name}\\s*(?:=\\s*["']([^"']+)["']|>\\s*([^<]+)<)`).exec(xmp);
  const part = tag('pdfaid:part'), conf = tag('pdfaid:conformance');
  if (part) out.push(`PDF/A-${(part[1] ?? part[2]).trim()}${(conf?.[1] ?? conf?.[2] ?? '').trim().toLowerCase()}`);
  const x = tag('pdfxid:GTS_PDFXVersion')?.slice(1).find(Boolean) ?? infoPdfx;
  if (x) out.push(x.trim());
  const ua = tag('pdfuaid:part');
  if (ua) out.push(`PDF/UA-${(ua[1] ?? ua[2]).trim()}`);
  return out;
}

/* ---------- fonts ---------- */

/** "ABCDEF+Helvetica-Bold" -> { name: "Helvetica-Bold", subset: true }. Names may contain #20-style escapes. */
export function parseFontName(raw: string): { name: string; subset: boolean } {
  const clean = raw.replace(/^\//, '').replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
  const m = /^([A-Z]{6})\+(.+)$/.exec(clean);
  return m ? { name: m[2], subset: true } : { name: clean || '(unnamed)', subset: false };
}

const STANDARD_14 = new Set(['Courier', 'Courier-Bold', 'Courier-Oblique', 'Courier-BoldOblique', 'Helvetica', 'Helvetica-Bold',
  'Helvetica-Oblique', 'Helvetica-BoldOblique', 'Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic', 'Symbol', 'ZapfDingbats']);
/** One of the 14 fonts every PDF reader must provide (so not embedding it is fine). */
export const isStandard14 = (name: string) => STANDARD_14.has(name);

/* ---------- colour spaces ---------- */

/** A colour space reduced to plain data: its family name and the few details we report. */
export interface CsSpec { family: string; n?: number; colorant?: string; colorants?: string[]; base?: CsSpec }
export type ColorModel = 'gray' | 'rgb' | 'cmyk' | 'spot' | 'lab' | 'pattern' | 'other';

const SHORT: Record<string, string> = { G: 'DeviceGray', RGB: 'DeviceRGB', CMYK: 'DeviceCMYK', I: 'Indexed' };

/** Human label and model for a colour space: ICCBased with 4 components -> "ICCBased (CMYK)", model cmyk. */
export function describeCs(cs: CsSpec): { label: string; model: ColorModel } {
  const family = SHORT[cs.family] ?? cs.family;
  switch (family) {
    case 'DeviceGray': case 'CalGray': return { label: family, model: 'gray' };
    case 'DeviceRGB': case 'CalRGB': return { label: family, model: 'rgb' };
    case 'DeviceCMYK': return { label: family, model: 'cmyk' };
    case 'ICCBased': {
      const model: ColorModel = cs.n === 1 ? 'gray' : cs.n === 3 ? 'rgb' : cs.n === 4 ? 'cmyk' : 'other';
      return { label: `ICCBased (${model === 'other' ? `${cs.n ?? '?'} components` : model === 'gray' ? 'Gray' : model.toUpperCase()})`, model };
    }
    case 'Lab': return { label: 'Lab', model: 'lab' };
    case 'Indexed': {
      const base = cs.base ? describeCs(cs.base) : { label: 'unknown base', model: 'other' as ColorModel };
      return { label: `Indexed (${base.label})`, model: base.model };
    }
    case 'Separation':
      if (cs.colorant === 'All' || cs.colorant === 'None') return { label: `Separation (${cs.colorant})`, model: 'other' };
      return { label: `Separation (${cs.colorant ?? '?'})`, model: 'spot' };
    case 'DeviceN': return { label: `DeviceN (${(cs.colorants ?? []).join(', ') || '?'})`, model: 'spot' };
    case 'Pattern': return { label: 'Pattern', model: 'pattern' };
    default: return { label: family || 'Unknown', model: 'other' };
  }
}

/** One line on what the colour mix means for print. */
export function printSummary(models: Set<ColorModel>): string {
  const has = (m: ColorModel) => models.has(m);
  if (!models.size) return 'No colour operators found (blank pages or text in the default black).';
  if (has('rgb') || has('lab')) {
    return has('cmyk') ? 'Mixed RGB and CMYK. A print shop will usually ask for everything in CMYK.' : 'RGB colour. Fine for screens; a print shop will convert it to CMYK, which can shift some colours.';
  }
  if (has('cmyk') || has('spot')) return `Print-ready colour: CMYK${has('spot') ? ' with spot colours' : ''}${has('gray') ? ' and grey' : ''}, no RGB.`;
  return 'Greyscale only.';
}

/**
 * Scan a decoded content stream for colour operators. Device operators (g/G, rg/RG, k/K) give a
 * family directly; cs/CS name a colour space (a Device* family or a resource name to look up).
 * Strings and inline image data are skipped so their bytes are not read as operators.
 */
export function scanColorOps(content: string): { device: Set<string>; named: Set<string> } {
  const device = new Set<string>();
  const named = new Set<string>();
  const text = content
    .replace(/\bBI\b[\s\S]*?\bID\b[\s\S]*?\bEI\b/g, ' ')
    .replace(/\((?:\\[\s\S]|[^\\)])*\)/g, ' ')
    .replace(/<[0-9a-fA-F\s]*>/g, ' ');
  const re = /\/([^\s/[\]()<>{}%]+)\s+(cs|CS)\b|(?:^|\s)(g|G|rg|RG|k|K)(?=[\s/[<(]|$)/g;
  for (const m of text.matchAll(re)) {
    if (m[1]) {
      const name = m[1];
      if (/^(DeviceGray|DeviceRGB|DeviceCMYK|Pattern)$/.test(name)) device.add(name); else named.add(name);
    } else {
      const op = m[3].toLowerCase();
      device.add(op === 'g' ? 'DeviceGray' : op === 'rg' ? 'DeviceRGB' : 'DeviceCMYK');
    }
  }
  return { device, named };
}

/* ---------- sizes ---------- */

export interface SizeRow { label: string; bytes: number; percent: number }

/**
 * Category sizes against the file size. Estimates that overshoot the file are scaled down; what is
 * left is "Structure and cross-reference overhead". Percentages (one decimal) add up to exactly 100
 * (largest-remainder rounding). Zero rows are dropped.
 */
export function sizeBreakdown(parts: { label: string; bytes: number }[], fileSize: number): SizeRow[] {
  if (!(fileSize > 0)) return [];
  const clean = parts.map((p) => ({ label: p.label, bytes: Math.max(0, Number.isFinite(p.bytes) ? p.bytes : 0) }));
  const sum = clean.reduce((a, p) => a + p.bytes, 0);
  const k = sum > fileSize ? fileSize / sum : 1;
  const rows = clean.map((p) => ({ label: p.label, bytes: Math.round(p.bytes * k) }));
  const used = rows.reduce((a, r) => a + r.bytes, 0);
  rows.push({ label: 'Structure and cross-reference overhead', bytes: Math.max(0, fileSize - used) });
  const nonZero = rows.filter((r) => r.bytes > 0);
  const tenths = nonZero.map((r) => (r.bytes / fileSize) * 1000);
  const floors = tenths.map(Math.floor);
  let left = 1000 - floors.reduce((a, b) => a + b, 0);
  const order = tenths.map((t, i) => [t - floors[i], i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) { if (left <= 0) break; floors[i]++; left--; }
  return nonZero.map((r, i) => ({ ...r, percent: floors[i] / 10 }));
}
