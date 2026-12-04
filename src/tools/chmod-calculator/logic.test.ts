import { describe, expect, it } from 'vitest';
import { parseOctal, toOctal, toSymbolic, parseSymbolic, toUgo, applyUmask } from './logic';

describe('chmod', () => {
  it('octal -> symbolic', () => {
    expect(toSymbolic(0o755)).toBe('rwxr-xr-x');
    expect(toSymbolic(0o644)).toBe('rw-r--r--');
    expect(toSymbolic(0o4755)).toBe('rwsr-xr-x');
    expect(toSymbolic(0o1777)).toBe('rwxrwxrwt');
    expect(toSymbolic(0o2644)).toBe('rw-r-Sr--');
    expect(toSymbolic(0o1644)).toBe('rw-r--r-T');
    expect(toSymbolic(0o4644)).toBe('rwSr--r--');
    expect(toSymbolic(0)).toBe('---------');
    expect(toSymbolic(0o7777)).toBe('rwsrwsrwt');
  });
  it('symbolic -> octal (round trip)', () => {
    for (const m of [0, 0o755, 0o644, 0o4755, 0o1777, 0o2644, 0o7777, 0o7000, 0o1644, 0o600])
      expect(parseSymbolic(toSymbolic(m))).toBe(m);
    expect(parseSymbolic('drwxr-xr-x')).toBe(0o755);
    expect(parseSymbolic('-rw-r--r--')).toBe(0o644);
    for (const s of ['', 'rwx', 'rwxrwxrwxx', 'xwrxwrxwr', 'rwtr-xr-x', 'rwxr-xr-s', 'zrwxr-xr-x']) expect(parseSymbolic(s), s).toBeNull();
  });
  it('parses octal', () => {
    expect(parseOctal('755')).toBe(0o755);
    expect(parseOctal('0755')).toBe(0o755);
    expect(parseOctal('4755')).toBe(0o4755);
    expect(parseOctal('7')).toBe(0o7);
    for (const s of ['', '8', '12345', '75a', '-755']) expect(parseOctal(s), s).toBeNull();
    expect(toOctal(0o755)).toBe('755');
    expect(toOctal(0o4755)).toBe('4755');
    expect(toOctal(0o7)).toBe('007');
  });
  it('ugo form', () => {
    expect(toUgo(0o755)).toBe('u=rwx,g=rx,o=rx');
    expect(toUgo(0o4750)).toBe('u=rwxs,g=rx,o=');
    expect(toUgo(0o1777)).toBe('u=rwx,g=rwx,o=rwxt');
  });
  it('umask', () => {
    expect(applyUmask(0o022)).toEqual({ file: 0o644, dir: 0o755 });
    expect(applyUmask(0o077)).toEqual({ file: 0o600, dir: 0o700 });
    expect(applyUmask(0o002)).toEqual({ file: 0o664, dir: 0o775 });
    expect(applyUmask(0)).toEqual({ file: 0o666, dir: 0o777 });
  });
});
