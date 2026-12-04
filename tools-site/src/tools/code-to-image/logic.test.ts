import { describe, it, expect } from 'vitest';
import { tokenize, toLines, prepare, validate, frame, LANGS, type Tok } from './logic';

const kinds = (toks: Tok[]) => toks.filter((t) => t.t !== 'plain' || t.v.trim()).map((t) => `${t.t}:${t.v.trim()}`);

describe('tokenize', () => {
  it('round-trips the input for every language', () => {
    const src = 'const a = "x\\"y"; // hi\n/* b */ f(1.5e3, 0xff) <div class="c">&amp;</div> $HOME `t ${x}`\n\tSELECT * FROM t; -- c\n# py\n';
    for (const id of Object.keys(LANGS)) expect(tokenize(src, id).map((t) => t.v).join('')).toBe(src);
  });

  it('colours TypeScript', () => {
    expect(kinds(tokenize('const n: Foo = add(1, "two"); // done', 'typescript'))).toEqual([
      'keyword:const', 'plain:n', 'punct::', 'type:Foo', 'punct:=', 'func:add', 'punct:(', 'number:1', 'punct:,', 'string:"two"', 'punct:);', 'comment:// done',
    ]);
  });

  it('handles escaped quotes and unterminated strings', () => {
    expect(kinds(tokenize('"a\\"b" x', 'javascript'))).toEqual(['string:"a\\"b"', 'plain:x']);
    expect(kinds(tokenize('"open\nnext', 'javascript'))).toEqual(['string:"open', 'plain:next']);
  });

  it('lets template literals and triple quotes span lines', () => {
    expect(tokenize('`a\nb`', 'javascript')).toEqual([{ t: 'string', v: '`a\nb`' }]);
    expect(tokenize('"""doc\nstring"""', 'python')).toEqual([{ t: 'string', v: '"""doc\nstring"""' }]);
  });

  it('treats an unterminated block comment as running to the end', () => {
    expect(tokenize('/* never closed\nx', 'c')).toEqual([{ t: 'comment', v: '/* never closed\nx' }]);
  });

  it('matches SQL keywords case-insensitively and keeps -- comments', () => {
    expect(kinds(tokenize("Select name FROM users WHERE id = 3 -- one", 'sql'))).toEqual([
      'keyword:Select', 'plain:name', 'keyword:FROM', 'plain:users', 'keyword:WHERE', 'plain:id', 'punct:=', 'number:3', 'comment:-- one',
    ]);
  });

  it('marks JSON keys apart from values', () => {
    expect(kinds(tokenize('{"a": "b", "n": true}', 'json'))).toEqual(['punct:{', 'prop:"a"', 'punct::', 'string:"b"', 'punct:,', 'prop:"n"', 'punct::', 'keyword:true', 'punct:}']);
  });

  it('marks CSS properties, colours and at-rules', () => {
    expect(kinds(tokenize('@media screen { a:hover { color: #fff; margin: 10px } }', 'css'))).toEqual([
      'keyword:@media', 'plain:screen', 'punct:{', 'plain:a', 'punct::', 'plain:hover', 'punct:{', 'prop:color', 'punct::', 'number:#fff', 'punct:;', 'prop:margin', 'punct::', 'number:10px', 'punct:}', 'punct:}',
    ]);
  });

  it('tokenizes markup tags, attributes and comments', () => {
    expect(kinds(tokenize('<!-- c --><a href="/x" hidden>Hi</a>', 'html'))).toEqual([
      'comment:<!-- c -->', 'punct:<', 'tag:a', 'attr:href', 'punct:=', 'string:"/x"', 'attr:hidden', 'punct:>', 'plain:Hi', 'punct:</', 'tag:a', 'punct:>',
    ]);
  });

  it('tells bash comments from # inside words', () => {
    expect(kinds(tokenize('echo $HOME a#b # note', 'bash'))).toEqual(['keyword:echo', 'prop:$HOME', 'plain:a', 'punct:#', 'plain:b', 'comment:# note']);
  });

  it('does not read digits inside identifiers as numbers', () => {
    expect(kinds(tokenize('x1 = v2', 'python'))).toEqual(['plain:x1', 'punct:=', 'plain:v2']);
  });

  it('returns no tokens for empty input and falls back to plain text', () => {
    expect(tokenize('', 'typescript')).toEqual([]);
    expect(tokenize('if x', 'klingon')).toEqual([{ t: 'plain', v: 'if x' }]);
  });
});

describe('toLines', () => {
  it('splits tokens across newlines', () => {
    expect(toLines([{ t: 'comment', v: '/* a\nb */' }, { t: 'plain', v: '\n' }])).toEqual([[{ t: 'comment', v: '/* a' }], [{ t: 'comment', v: 'b */' }], []]);
  });
  it('gives one empty line for no tokens', () => expect(toLines([])).toEqual([[]]));
});

describe('prepare', () => {
  it('expands tabs to the next stop', () => expect(prepare('a\tb\n\tc', 4)).toBe('a   b\n    c'));
  it('removes the shared indent, trailing spaces and blank edges', () => {
    expect(prepare('\n    if (x) {  \r\n      y();\n    }\n\n', 2)).toBe('if (x) {\n  y();\n}');
  });
  it('keeps code without indent untouched', () => expect(prepare('a\n  b', 2)).toBe('a\n  b'));
});

describe('validate', () => {
  it('needs code', () => expect(validate('  \n')).toMatch(/Paste/));
  it('caps lines and columns', () => {
    expect(validate('x\n'.repeat(401))).toMatch(/400/);
    expect(validate('x'.repeat(241))).toMatch(/240/);
    expect(validate('ok')).toBeNull();
  });
});

describe('frame', () => {
  it('adds padding, window chrome and gutter', () => {
    const f = frame({ codeW: 300, lines: 10, fontSize: 20, lineNumbers: true, chrome: true, padding: 40, digitW: 12 });
    expect(f).toEqual({ lineH: 32, inner: 30, gutter: 48, bar: 52, winW: 408, winH: 432, w: 488, h: 512 });
  });
  it('drops chrome and gutter when off', () => {
    const f = frame({ codeW: 100, lines: 1, fontSize: 10, lineNumbers: false, chrome: false, padding: 0, digitW: 6 });
    expect(f).toMatchObject({ gutter: 0, bar: 0, winW: 130, winH: 46, w: 130, h: 46 });
  });
});
