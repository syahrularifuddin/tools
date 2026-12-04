// Expression evaluator: own tokenizer + recursive-descent parser (no eval).
//
// Grammar, lowest precedence first:
//   expr    := term (('+' | '-') term)*            a + b% means a + a·b/100
//   term    := unary (('*' | '/' | implicit) unary)*
//   unary   := ('-' | '+') unary | power
//   power   := postfix ('^' unary)?                right-associative; -2^2 = -4, 2^-1 = 0.5
//   postfix := primary ('!' | '%')*
//   primary := number | constant | Ans | '(' expr ')'? | func ( '(' expr ')' | unary )
import { clean } from '../../lib/num';

export type Angle = 'deg' | 'rad';
export type Result = { value: number } | { error: string };
type Tok = { t: 'num'; v: number; s: string } | { t: 'id'; v: string; s: string } | { t: 'op'; v: string; s: string };

class CalcError extends Error {}
const fail = (m: string): never => { throw new CalcError(m); };

const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };
const SYMBOLS: Record<string, string> = { '×': '*', '·': '*', '÷': '/', '−': '-', '–': '-', '√': 'sqrt', '∛': 'cbrt', 'π': 'pi' };

export function tokenize(src: string, dec = '.'): Tok[] | string {
  const out: Tok[] = [];
  const numRe = dec === ',' ? /^(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?/ : /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/;
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    const rest = src.slice(i);
    const num = numRe.exec(rest);
    if (num) { out.push({ t: 'num', v: Number(num[0].replace(',', '.')), s: num[0] }); i += num[0].length; continue; }
    if (c === '*' && src[i + 1] === '*') { out.push({ t: 'op', v: '^', s: '**' }); i += 2; continue; }
    if (c === '²' || c === '³') { out.push({ t: 'op', v: '^', s: c }, { t: 'num', v: c === '²' ? 2 : 3, s: c }); i++; continue; }
    const sym = SYMBOLS[c];
    if (sym) { out.push(/[a-z]/.test(sym) ? { t: 'id', v: sym, s: c } : { t: 'op', v: sym, s: c }); i++; continue; }
    if ('+-*/^%!()'.includes(c)) { out.push({ t: 'op', v: c, s: c }); i++; continue; }
    const id = /^(?:log2(?![\d.])|[a-zA-Z]+)/.exec(rest);
    if (id) { out.push({ t: 'id', v: id[0].toLowerCase(), s: id[0] }); i += id[0].length; continue; }
    return `Unexpected "${c}"`;
  }
  return out;
}

/** Tiny results of trig on a modest radian input are rounding error: sin(π) is 0, not 1.22e-16.
 *  The bound (1e-15·|x|, a few ulps of x) still keeps real values like sin(3.14159265358979) = 3.2e-15.
 *  Past 1e6 the input itself carries that much error, so the value is shown as computed. */
const snap = (v: number, x: number) => (Math.abs(x) <= 1e6 && Math.abs(v) < 1e-15 * Math.abs(x) ? 0 : v);

function makeFuncs(angle: Angle): Record<string, (x: number) => number> {
  const deg = angle === 'deg';
  const fromRad = (x: number) => (deg ? (x * 180) / Math.PI : x);
  /** Degrees: split x into k·90° + d exactly (|d| ≤ 45°), so multiples of 90° are exact and
   *  nothing near them loses digits to the rounding of π. Returns [sin, cos] and the quadrant. */
  const degParts = (x: number) => {
    const r = x % 360, k = Math.round(r / 90), d = r - 90 * k;
    const s = Math.sin((d * Math.PI) / 180), c = Math.cos((d * Math.PI) / 180), j = ((k % 4) + 4) % 4;
    return { j, d, sin: [s, c, -s, -c][j], cos: [c, -s, -c, s][j] };
  };
  const inUnit = (x: number, name: string) => (x < -1 || x > 1 ? fail(`${name} needs a value from −1 to 1`) : x);
  const positive = (x: number, name: string) => (x <= 0 ? fail(`${name} needs a number above 0`) : x);
  return {
    sin: (x) => (deg ? degParts(x).sin + 0 : snap(Math.sin(x), x)),
    cos: (x) => (deg ? degParts(x).cos + 0 : snap(Math.cos(x), x)),
    tan: (x) => {
      if (deg) {
        const p = degParts(x);
        if (p.j % 2 && p.d === 0) fail('tan is undefined at ±90°');
        return p.sin / p.cos + 0;
      }
      if (snap(Math.cos(x), x) === 0) fail('tan is undefined here'); // agrees with cos(x) showing 0
      return snap(Math.tan(x), x);
    },
    asin: (x) => fromRad(Math.asin(inUnit(x, 'asin'))),
    acos: (x) => fromRad(Math.acos(inUnit(x, 'acos'))),
    atan: (x) => fromRad(Math.atan(x)),
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh,
    acosh: (x) => (x < 1 ? fail('acosh needs a value ≥ 1') : Math.acosh(x)),
    atanh: (x) => (x <= -1 || x >= 1 ? fail('atanh needs a value between −1 and 1') : Math.atanh(x)),
    ln: (x) => Math.log(positive(x, 'ln')),
    log: (x) => Math.log10(positive(x, 'log')),
    log2: (x) => Math.log2(positive(x, 'log2')),
    sqrt: (x) => (x < 0 ? fail('√ of a negative number is not real') : Math.sqrt(x)),
    cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp,
  };
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) fail('! needs a whole number ≥ 0');
  if (n > 170) fail('Factorial too large (max 170!)');
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}

/** Real power, including odd roots of negatives: (-8)^(1/3) = -2. */
function power(b: number, e: number): number {
  if (b === 0 && e < 0) fail('Division by zero');
  if (b < 0 && !Number.isInteger(e)) {
    for (let d = 3; d <= 99; d += 2) {
      const n = Math.round(e * d);
      if (Math.abs(e * d - n) < 1e-9) return (n % 2 ? -1 : 1) * Math.pow(-b, e);
    }
    fail('A negative number to a fractional power is not real');
  }
  return Math.pow(b, e);
}

export function evaluate(src: string, opts: { angle: Angle; ans?: number; dec?: string }): Result {
  const tk = tokenize(src, opts.dec);
  if (typeof tk === 'string') return { error: tk };
  const toks: Tok[] = tk;
  if (!toks.length) return { error: 'Enter an expression' };
  const F = makeFuncs(opts.angle);
  let i = 0;
  const isOp = (v: string) => { const t = toks[i]; return t?.t === 'op' && t.v === v; };
  // Implicit multiplication: 2π, 3(4), (1+2)(3), 2sin(30). Two bare numbers in a row are an error.
  const startsPrimary = () => {
    const t = toks[i];
    if (!t) return false;
    if (t.t === 'num') return toks[i - 1]?.t !== 'num';
    return t.t === 'id' || (t.t === 'op' && t.v === '(');
  };

  function expr(): number {
    let [v] = term();
    while (isOp('+') || isOp('-')) {
      const op = toks[i++].v;
      const [r, pct] = term();
      const d = pct ? v * r : r; // 50 + 10% = 55
      v = op === '+' ? v + d : v - d;
    }
    return v;
  }
  function term(): [number, boolean] {
    let [v, pct] = unary();
    for (;;) {
      let op: string;
      if (isOp('*') || isOp('/')) op = toks[i++].v as string;
      else if (startsPrimary()) op = '*';
      else return [v, pct];
      const [r] = unary();
      pct = false;
      if (op === '/') { if (r === 0) fail('Division by zero'); v /= r; } else v *= r;
    }
  }
  function unary(): [number, boolean] {
    if (isOp('-')) { i++; const [v, p] = unary(); return [-v, p]; }
    if (isOp('+')) { i++; return unary(); }
    return pow();
  }
  function pow(): [number, boolean] {
    const [b, pct] = postfix();
    if (!isOp('^')) return [b, pct];
    i++;
    return [power(b, unary()[0]), false];
  }
  function postfix(): [number, boolean] {
    let v = primary(), pct = false;
    for (;;) {
      if (isOp('!')) { i++; v = factorial(v); pct = false; }
      else if (isOp('%')) { i++; v /= 100; pct = true; }
      else return [v, pct];
    }
  }
  function primary(): number {
    const t = toks[i];
    if (!t) return fail('Missing a number at the end');
    if (t.t === 'num') { i++; return t.v; }
    if (t.t === 'op') {
      if (t.v !== '(') return fail(t.v === ')' ? 'Missing (' : `Missing a number before ${t.s}`);
      i++;
      if (isOp(')')) fail('Empty parentheses');
      const v = expr();
      if (isOp(')')) i++;
      else if (i < toks.length) fail('Missing )');
      return v; // an unclosed "(" at the end closes itself
    }
    i++;
    if (t.v in CONSTS) return CONSTS[t.v];
    if (t.v === 'ans') return opts.ans ?? 0;
    const f = F[t.v];
    if (!f) return fail(`Unknown name "${t.s}"`);
    if (!toks[i]) return fail(`${t.s} needs a value`);
    return f(isOp('(') ? primary() : unary()[0]);
  }

  try {
    const v = expr();
    if (i < toks.length) {
      const t = toks[i];
      fail(t.t === 'op' && t.v === ')' ? 'Missing (' : t.t === 'num' ? `Missing operator before ${t.s}` : `Unexpected ${t.s}`);
    }
    if (Number.isNaN(v)) return { error: 'Undefined result' };
    if (!Number.isFinite(v)) return { error: 'Result too large' };
    const c = clean(v);
    return { value: Object.is(c, -0) ? 0 : c };
  } catch (e) {
    if (e instanceof CalcError) return { error: e.message };
    throw e;
  }
}

/** Unclosed "(" count, to show the parentheses that will be closed automatically. */
export function openParens(src: string): number {
  let n = 0;
  for (const c of src) { if (c === '(') n++; else if (c === ')' && n > 0) n--; }
  return n;
}
