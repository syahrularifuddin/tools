import { describe, expect, it } from 'vitest';
import { convertCase, splitWords } from './logic';

describe('splitWords', () => {
  it('splits camel, acronyms, separators and digits', () => {
    expect(splitWords('XMLHttpRequest')).toEqual(['XML', 'Http', 'Request']);
    expect(splitWords('user_id-value.name/path')).toEqual(['user', 'id', 'value', 'name', 'path']);
    expect(splitWords('version2Update v2')).toEqual(['version2', 'Update', 'v2']);
    expect(splitWords("don't stop")).toEqual(['dont', 'stop']);
    expect(splitWords('  ')).toEqual([]);
  });
  it('keeps accented and non-Latin letters', () => {
    expect(splitWords('Crème brûlée')).toEqual(['Crème', 'brûlée']);
    expect(splitWords('привет мир')).toEqual(['привет', 'мир']);
  });
});

describe('convertCase', () => {
  const t = 'Hello world, foo BAR';
  it('programmer cases', () => {
    expect(convertCase(t, 'camel')).toBe('helloWorldFooBar');
    expect(convertCase(t, 'pascal')).toBe('HelloWorldFooBar');
    expect(convertCase(t, 'snake')).toBe('hello_world_foo_bar');
    expect(convertCase(t, 'kebab')).toBe('hello-world-foo-bar');
    expect(convertCase(t, 'constant')).toBe('HELLO_WORLD_FOO_BAR');
    expect(convertCase(t, 'dot')).toBe('hello.world.foo.bar');
    expect(convertCase(t, 'path')).toBe('hello/world/foo/bar');
    expect(convertCase('getHTTPResponseCode', 'snake')).toBe('get_http_response_code');
  });
  it('converts each line separately', () => {
    expect(convertCase('first name\nlast name', 'camel')).toBe('firstName\nlastName');
  });
  it('lower and upper keep punctuation', () => {
    expect(convertCase('Ärger, Straße!', 'upper')).toBe('ÄRGER, STRASSE!');
    expect(convertCase('ÄRGER, OK!', 'lower')).toBe('ärger, ok!');
  });
  it('title case keeps small words lower except first and last', () => {
    expect(convertCase('the lord of the rings', 'title')).toBe('The Lord of the Rings');
    expect(convertCase('what are you looking at', 'title')).toBe('What Are You Looking At');
    expect(convertCase('a tale of two cities: the end', 'title')).toBe('A Tale of Two Cities: The End');
    expect(convertCase('NASA and the iPhone', 'title')).toBe('NASA and the iPhone');
    expect(convertCase('HELLO OF WORLD', 'title')).toBe('Hello of World');
    expect(convertCase("it's a dog's life", 'title')).toBe("It's a Dog's Life");
  });
  it('sentence case', () => {
    expect(convertCase('HELLO WORLD. HOW ARE YOU? i AM FINE', 'sentence')).toBe('Hello world. How are you? I am fine');
    expect(convertCase('my NASA trip.\nnext line here', 'sentence')).toBe('My NASA trip.\nNext line here');
  });
  it('empty and junk input', () => {
    for (const c of ['camel', 'title', 'sentence', 'upper'] as const) expect(convertCase('', c)).toBe('');
    expect(convertCase('!!! ---', 'kebab')).toBe('');
  });
  it('emoji survive prose cases', () => {
    expect(convertCase('hi 👋 there', 'title')).toBe('Hi 👋 There');
  });
  it('handles huge input quickly', () => {
    const big = 'lorem ipsum dolor sit amet '.repeat(40000);
    const t0 = performance.now();
    expect(convertCase(big, 'title').startsWith('Lorem Ipsum Dolor')).toBe(true);
    expect(convertCase(big, 'camel').length).toBeGreaterThan(0);
    expect(performance.now() - t0).toBeLessThan(2000);
  });
});
