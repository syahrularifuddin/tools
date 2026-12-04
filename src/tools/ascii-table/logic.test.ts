import { describe, it, expect } from 'vitest';
import { rows, search } from './logic';

describe('ascii table', () => {
  it('has 128 rows with correct bases', () => {
    expect(rows).toHaveLength(128);
    expect(rows[65]).toEqual({ dec: 65, hex: '41', oct: '101', bin: '1000001', char: 'A', name: 'Latin capital letter A' });
    expect(rows[0].char).toBe('NUL');
    expect(rows[10].name).toMatch(/Line feed/);
    expect(rows[32].name).toBe('Space');
    expect(rows[127]).toMatchObject({ hex: '7F', oct: '177', bin: '1111111', char: 'DEL' });
    expect(rows.every((r) => r.name && r.char)).toBe(true);
  });

  it('searches by decimal, hex, char and words', () => {
    expect(search('').length).toBe(128);
    expect(search('0x41').map((r) => r.dec)).toEqual([65]);
    expect(search('\\x7e').map((r) => r.dec)).toEqual([126]);
    expect(search('tilde').map((r) => r.dec)).toEqual([126]);
    expect(search('~').map((r) => r.dec)).toEqual([126]);
    expect(search('esc').map((r) => r.dec)).toEqual([16, 27]);
    // "1" is decimal 1, hex 0x01 and the character "1".
    expect(search('1').map((r) => r.dec)).toEqual([1, 49]);
    // "20" is decimal 20 and hex 0x20 (space).
    expect(search('20').map((r) => r.dec)).toEqual([20, 32]);
    expect(search('zzzz')).toEqual([]);
  });
});
