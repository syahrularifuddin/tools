// Text case conversions. Programmer cases split text into words; prose cases keep punctuation.
// Each line is converted on its own, so a pasted list of names stays a list.

export type CaseId =
  | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant' | 'dot' | 'path'
  | 'lower' | 'upper' | 'title' | 'sentence';

export const cases: { id: CaseId; name: string; example: string }[] = [
  { id: 'camel', name: 'camelCase', example: 'helloWorld' },
  { id: 'pascal', name: 'PascalCase', example: 'HelloWorld' },
  { id: 'snake', name: 'snake_case', example: 'hello_world' },
  { id: 'kebab', name: 'kebab-case', example: 'hello-world' },
  { id: 'constant', name: 'CONSTANT_CASE', example: 'HELLO_WORLD' },
  { id: 'dot', name: 'dot.case', example: 'hello.world' },
  { id: 'path', name: 'path/case', example: 'hello/world' },
  { id: 'lower', name: 'lowercase', example: 'hello world' },
  { id: 'upper', name: 'UPPERCASE', example: 'HELLO WORLD' },
  { id: 'title', name: 'Title Case', example: 'Hello World' },
  { id: 'sentence', name: 'Sentence case', example: 'Hello world' },
];

/** Split an identifier or phrase into words: "XMLHttpRequest v2" -> XML, Http, Request, v2. */
export function splitWords(s: string): string[] {
  return s
    .replace(/['’]/g, '')
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);
}

const cap = (w: string) => {
  const [first = '', ...rest] = w;
  return first.toUpperCase() + rest.join('').toLowerCase();
};
const upperFirst = (w: string) => {
  const [first = '', ...rest] = w;
  return first.toUpperCase() + rest.join('');
};

function joinCase(line: string, id: CaseId): string {
  const w = splitWords(line);
  switch (id) {
    case 'camel': return w.map((x, i) => (i ? cap(x) : x.toLowerCase())).join('');
    case 'pascal': return w.map(cap).join('');
    case 'snake': return w.map((x) => x.toLowerCase()).join('_');
    case 'kebab': return w.map((x) => x.toLowerCase()).join('-');
    case 'constant': return w.map((x) => x.toUpperCase()).join('_');
    case 'dot': return w.map((x) => x.toLowerCase()).join('.');
    default: return w.map((x) => x.toLowerCase()).join('/');
  }
}

const SMALL = new Set('a an and as at but by en for if in nor of off on or per so the to up via vs yet'.split(' '));
const WORD = /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu;

/** Words like NASA or iPhone keep their case unless the whole text is shouting. */
const keepsCase = (w: string, allCaps: boolean) => !allCaps && /.\p{Lu}/u.test(w);

/** Mostly upper-case text (caps lock left on) is treated as having no meaningful case. */
function shouting(text: string): boolean {
  const up = text.match(/\p{Lu}/gu)?.length ?? 0;
  const low = text.match(/\p{Ll}/gu)?.length ?? 0;
  return up > 0 && up >= 3 * low;
}

function titleLine(line: string, allCaps: boolean): string {
  const total = line.match(WORD)?.length ?? 0;
  let i = -1;
  return line.replace(WORD, (w, offset: number) => {
    i++;
    if (keepsCase(w, allCaps)) return w;
    const lower = w.toLowerCase();
    // First and last words, and words after a colon or sentence end, are always capitalised.
    const before = line.slice(Math.max(0, offset - 3), offset).trimEnd();
    const inner = i > 0 && i < total - 1 && !/[:.!?—–-]$/.test(before);
    return inner && SMALL.has(lower) ? lower : cap(w);
  });
}

function sentenceText(text: string, allCaps: boolean): string {
  let start = true;
  return text.replace(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*|[.!?]+|\n/gu, (tok) => {
    if (/^[.!?\n]/.test(tok)) { start = true; return tok; }
    const first = start;
    start = false;
    if (keepsCase(tok, allCaps)) return tok;
    const lower = tok.toLowerCase();
    if (first) return upperFirst(lower);
    return lower === 'i' || lower.startsWith('i’') || lower.startsWith("i'") ? upperFirst(lower) : lower;
  });
}

export function convertCase(text: string, id: CaseId): string {
  if (id === 'lower') return text.toLowerCase();
  if (id === 'upper') return text.toUpperCase();
  const allCaps = shouting(text);
  if (id === 'sentence') return sentenceText(text, allCaps);
  return text.split('\n').map((line) => (id === 'title' ? titleLine(line, allCaps) : joinCase(line, id))).join('\n');
}
