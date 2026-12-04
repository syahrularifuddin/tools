// Unicode text styles: each style maps A–Z, a–z and 0–9 to other code points
// (Mathematical Alphanumeric Symbols, enclosed letters, fullwidth forms…) or adds combining marks.
// Characters a style has no glyph for are left as they are.

export interface Style { id: string; name: string; convert: (s: string) => string }

const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LO = 'abcdefghijklmnopqrstuvwxyz';
const DIG = '0123456789';

type Table = Map<string, string>;

/** Build a table from consecutive code point blocks; `holes` fill reserved gaps (e.g. italic h is ℎ). */
function block(upper: number | null, lower: number | null, digits: number | null = null, holes: Record<string, string> = {}): Table {
  const m: Table = new Map();
  [...UP].forEach((c, i) => { if (upper != null) m.set(c, String.fromCodePoint(upper + i)); });
  [...LO].forEach((c, i) => { if (lower != null) m.set(c, String.fromCodePoint(lower + i)); });
  [...DIG].forEach((c, i) => { if (digits != null) m.set(c, String.fromCodePoint(digits + i)); });
  for (const [k, v] of Object.entries(holes)) m.set(k, v);
  return m;
}

/** Table from two strings of equal grapheme length. */
function pairs(from: string, to: string): Table {
  const a = [...from], b = [...to];
  return new Map(a.map((c, i) => [c, b[i]]).filter(([, v]) => v && v !== '_') as [string, string][]);
}

const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const graphemes = (s: string) => [...seg.segment(s)].map((x) => x.segment);

const map = (t: Table) => (s: string) => [...s].map((c) => t.get(c) ?? c).join('');
/** Combining mark after every visible grapheme (spaces stay clean so words don't join up). */
const mark = (m: string) => (s: string) => graphemes(s).map((g) => (/\s/.test(g) ? g : g + m)).join('');

const circledDigits = new Map([...'123456789'].map((d, i) => [d, String.fromCodePoint(0x2460 + i)]));
circledDigits.set('0', '⓪');
const negDigits = new Map([...'123456789'].map((d, i) => [d, String.fromCodePoint(0x2776 + i)]));
negDigits.set('0', '⓿');
const capsOnly = (start: number, digits?: Table) => {
  const m = block(start, null);
  [...LO].forEach((c, i) => m.set(c, String.fromCodePoint(start + i)));
  digits?.forEach((v, k) => m.set(k, v));
  return m;
};

const FLIP = pairs(
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?\'"()[]{}<>_&;',
  'ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz∀ꓭƆꓷƎℲ⅁HIſꓘ⅂WNOԀꝹꓤSꓕՈΛMX⅄Z0⇂↊Ɛᔭ59Ɫ86˙\'¡¿,„)(][}{><‾⅋؛',
);

const TABLES: Record<string, Table> = {
  bold: block(0x1d400, 0x1d41a, 0x1d7ce),
  italic: block(0x1d434, 0x1d44e, null, { h: 'ℎ' }),
  boldItalic: block(0x1d468, 0x1d482),
  script: block(0x1d49c, 0x1d4b6, null, { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' }),
  boldScript: block(0x1d4d0, 0x1d4ea),
  fraktur: block(0x1d504, 0x1d51e, null, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' }),
  boldFraktur: block(0x1d56c, 0x1d586),
  doubleStruck: block(0x1d538, 0x1d552, 0x1d7d8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }),
  sans: block(0x1d5a0, 0x1d5ba, 0x1d7e2),
  sansBold: block(0x1d5d4, 0x1d5ee, 0x1d7ec),
  sansItalic: block(0x1d608, 0x1d622),
  sansBoldItalic: block(0x1d63c, 0x1d656),
  monospace: block(0x1d670, 0x1d68a, 0x1d7f6),
  fullwidth: new Map([...Array(94)].map((_, i) => [String.fromCharCode(0x21 + i), String.fromCharCode(0xff01 + i)] as [string, string]).concat([[' ', '　']])),
  circled: (() => { const m = block(0x24b6, 0x24d0); circledDigits.forEach((v, k) => m.set(k, v)); return m; })(),
  negCircled: capsOnly(0x1f150, negDigits),
  squared: capsOnly(0x1f130),
  negSquared: capsOnly(0x1f170),
  parenthesized: (() => { const m = block(null, 0x249c); [...'123456789'].forEach((d, i) => m.set(d, String.fromCodePoint(0x2474 + i))); return m; })(),
  smallCaps: pairs(LO, 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'),
  superscript: pairs(LO + UP + DIG + '+-=()', 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖ_ʳˢᵗᵘᵛʷˣʸᶻᴬᴮ_ᴰᴱ_ᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾ_ᴿ_ᵀᵁⱽᵂ___⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾'),
  subscript: pairs('aehijklmnoprstuvx' + DIG + '+-=()', 'ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎'),
};

export const STYLES: Style[] = [
  { id: 'bold', name: 'Bold (serif)', convert: map(TABLES.bold) },
  { id: 'italic', name: 'Italic (serif)', convert: map(TABLES.italic) },
  { id: 'boldItalic', name: 'Bold italic (serif)', convert: map(TABLES.boldItalic) },
  { id: 'sansBold', name: 'Bold (sans)', convert: map(TABLES.sansBold) },
  { id: 'sansItalic', name: 'Italic (sans)', convert: map(TABLES.sansItalic) },
  { id: 'sansBoldItalic', name: 'Bold italic (sans)', convert: map(TABLES.sansBoldItalic) },
  { id: 'sans', name: 'Sans serif', convert: map(TABLES.sans) },
  { id: 'script', name: 'Cursive script', convert: map(TABLES.script) },
  { id: 'boldScript', name: 'Bold cursive script', convert: map(TABLES.boldScript) },
  { id: 'fraktur', name: 'Gothic (Fraktur)', convert: map(TABLES.fraktur) },
  { id: 'boldFraktur', name: 'Bold Gothic', convert: map(TABLES.boldFraktur) },
  { id: 'doubleStruck', name: 'Double-struck', convert: map(TABLES.doubleStruck) },
  { id: 'monospace', name: 'Monospace', convert: map(TABLES.monospace) },
  { id: 'fullwidth', name: 'Fullwidth (vaporwave)', convert: map(TABLES.fullwidth) },
  { id: 'circled', name: 'Bubble', convert: map(TABLES.circled) },
  { id: 'negCircled', name: 'Black bubble', convert: map(TABLES.negCircled) },
  { id: 'squared', name: 'Squared', convert: map(TABLES.squared) },
  { id: 'negSquared', name: 'Black squared', convert: map(TABLES.negSquared) },
  { id: 'parenthesized', name: 'Parenthesised', convert: map(TABLES.parenthesized) },
  { id: 'smallCaps', name: 'Small caps', convert: (s) => map(TABLES.smallCaps)(s.toLowerCase()) },
  { id: 'superscript', name: 'Superscript (tiny)', convert: map(TABLES.superscript) },
  { id: 'subscript', name: 'Subscript', convert: map(TABLES.subscript) },
  { id: 'upsideDown', name: 'Upside down', convert: (s) => graphemes(s).reverse().map((g) => FLIP.get(g) ?? g).join('') },
  { id: 'mirror', name: 'Reversed', convert: (s) => graphemes(s).reverse().join('') },
  { id: 'strike', name: 'Strikethrough', convert: mark('̶') },
  { id: 'slash', name: 'Slashed', convert: mark('̸') },
  { id: 'underline', name: 'Underline', convert: mark('̲') },
  { id: 'doubleUnderline', name: 'Double underline', convert: mark('̳') },
  { id: 'overline', name: 'Overline', convert: mark('̅') },
  { id: 'spaced', name: 'Spaced out', convert: (s) => graphemes(s).join(' ') },
];

export const styleById = Object.fromEntries(STYLES.map((s) => [s.id, s])) as Record<string, Style>;

// ---- Fancy → plain -------------------------------------------------------

const REVERSE: Table = (() => {
  const m: Table = new Map();
  for (const [id, t] of Object.entries(TABLES)) {
    if (id === 'smallCaps') continue; // small caps letters are real IPA letters in other text; handled below
    t.forEach((v, k) => { if (!m.has(v)) m.set(v, k); });
  }
  TABLES.smallCaps.forEach((v, k) => { if (v !== k) m.set(v, k); });
  return m;
})();
const UNFLIP: Table = new Map([...FLIP].filter(([k, v]) => k !== v).map(([k, v]) => [v, k]));
// Letters that only appear in flipped text; one of them means the text is upside down.
const FLIP_ONLY = /[ɐɔǝɟƃɥᴉɾʞɯɹʇʌʍʎ∀ꓭƆꓷƎℲ⅁ſꓘ⅂ԀꝹꓤꓕՈ⅄⇂↊Ɛᔭ¡¿]/u;
const STYLE_MARKS = /[̶̸̲̳̅]/g;

export function isUpsideDown(s: string): boolean { return FLIP_ONLY.test(s); }

/** Undo the styles above: map known glyphs back, NFKC for the rest, drop styling marks, unflip upside-down text. */
export function toPlain(s: string): string {
  let out = s.replace(STYLE_MARKS, '');
  if (isUpsideDown(out)) out = graphemes(out).reverse().map((g) => UNFLIP.get(g) ?? g).join('');
  out = [...out].map((c) => REVERSE.get(c) ?? c).join('');
  // NFKC folds other compatibility forms (e.g. ﬁ, ², ㎏) but would also split ⑴ into "(1)"; mapped glyphs are already ASCII.
  return out.normalize('NFKC');
}
