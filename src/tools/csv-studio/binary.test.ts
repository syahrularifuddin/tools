import { describe, expect, it } from 'vitest';
import { binaryMessage } from './binary';

describe('binaryMessage', () => {
  it('flags ZIP/XLSX and NUL bytes, passes text', () => {
    expect(binaryMessage('PK\x03\x04\x14\0\0')).toMatch(/ZIP or Excel/);
    expect(binaryMessage('\xd0\xcf\x11\xe0\0\0')).toMatch(/binary/);
    expect(binaryMessage('a,b\n1,2\n')).toBe('');
    expect(binaryMessage('PKG,name\n1,x')).toBe('');
  });
});
