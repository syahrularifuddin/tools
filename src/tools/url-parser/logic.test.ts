import { describe, it, expect } from 'vitest';
import { parseUrl, type ParsedUrl } from './logic';

const ok = (s: string) => { const r = parseUrl(s); if ('error' in r) throw new Error(r.error); return r as ParsedUrl; };

describe('parseUrl', () => {
  it('splits every part', () => {
    const r = ok('https://ana:p%40ss@example.com:8080/a/b%20c/?x=1&y=two+words&x=3#top');
    expect(r).toMatchObject({
      protocol: 'https:', origin: 'https://example.com:8080', username: 'ana', password: 'p@ss',
      hostname: 'example.com', port: '8080', defaultPort: '443', pathname: '/a/b%20c/',
      segments: ['a', 'b c'], search: '?x=1&y=two+words&x=3', hash: '#top', assumed: false,
    });
    expect(r.params).toEqual([['x', '1'], ['y', 'two words'], ['x', '3']]);
  });
  it('drops a default port and lowercases the host', () => {
    expect(ok('HTTP://Example.COM:80/').port).toBe('');
    expect(ok('HTTP://Example.COM:80/').hostname).toBe('example.com');
  });
  it('assumes https when the scheme is missing', () => {
    expect(ok('example.com/docs?a=1')).toMatchObject({ protocol: 'https:', hostname: 'example.com', assumed: true });
    expect(ok('localhost:3000/api')).toMatchObject({ hostname: 'localhost', port: '3000', assumed: true });
    expect(ok('//example.org/x')).toMatchObject({ hostname: 'example.org', pathname: '/x' });
  });
  it('handles Unicode hosts, paths and emoji', () => {
    const r = ok('https://bücher.example/ü/😀?q=café');
    expect(r.hostname).toBe('xn--bcher-kva.example');
    expect(r.segments).toEqual(['ü', '😀']);
    expect(r.params).toEqual([['q', 'café']]);
  });
  it('handles non-hierarchical schemes', () => {
    expect(ok('mailto:ana@example.com?subject=Hi')).toMatchObject({ protocol: 'mailto:', origin: '', params: [['subject', 'Hi']] });
  });
  it('keeps malformed escapes as typed', () => {
    expect(ok('https://example.com/%E0%A4%A').segments).toEqual(['%E0%A4%A']);
  });
  it('rejects empty and invalid input', () => {
    expect(parseUrl('   ')).toEqual({ error: 'Enter a URL.' });
    expect('error' in parseUrl('https://exa mple.com')).toBe(true);
    expect('error' in parseUrl('https://[::1')).toBe(true);
    expect('error' in parseUrl('http://')).toBe(true);
  });
});
